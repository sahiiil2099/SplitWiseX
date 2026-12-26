const prisma = require('../config/prisma');
const ApiError = require('../utils/ApiError');
const catchAsync = require('../utils/catchAsync');
const { getPagination, buildMeta } = require('../utils/pagination');

const memberSelect = {
  id: true,
  role: true,
  joinedAt: true,
  user: { select: { id: true, name: true, email: true } },
};

// Create a group and add the creator as its first ADMIN member.
// Two related writes -> must be atomic.
const create = catchAsync(async (req, res) => {
  const { name } = req.body;

  const group = await prisma.$transaction(async (tx) => {
    const g = await tx.group.create({ data: { name, createdBy: req.user.id } });
    await tx.groupMember.create({
      data: { groupId: g.id, userId: req.user.id, role: 'ADMIN' },
    });
    return g;
  });

  res.status(201).json({ group });
});

// List groups the current user belongs to.
const list = catchAsync(async (req, res) => {
  const pagination = getPagination(req.query);

  const where = { members: { some: { userId: req.user.id } } };

  const [items, totalCount] = await prisma.$transaction([
    prisma.group.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: pagination.skip,
      take: pagination.take,
      include: { _count: { select: { members: true } } },
    }),
    prisma.group.count({ where }),
  ]);

  res.json({ items, meta: buildMeta(pagination, totalCount) });
});

// req.membership already verified by requireGroupMember middleware.
const getOne = catchAsync(async (req, res) => {
  const group = await prisma.group.findUnique({
    where: { id: req.params.groupId },
    include: { members: { select: memberSelect } },
  });
  if (!group) throw ApiError.notFound('Group not found');
  res.json({ group });
});

const addMember = catchAsync(async (req, res) => {
  const { groupId } = req.params;
  const { email } = req.body;

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw ApiError.notFound('No user with this email exists');

  const existing = await prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId, userId: user.id } },
  });
  if (existing) throw ApiError.conflict('User is already a member of this group');

  const member = await prisma.groupMember.create({
    data: { groupId, userId: user.id, role: 'MEMBER' },
  });

  res.status(201).json({ member });
});

const removeMember = catchAsync(async (req, res) => {
  const { groupId, userId } = req.params;

  const member = await prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId, userId } },
  });
  if (!member) throw ApiError.notFound('Member not found in this group');

  if (member.role === 'ADMIN') {
    const adminCount = await prisma.groupMember.count({ where: { groupId, role: 'ADMIN' } });
    if (adminCount <= 1) {
      throw ApiError.badRequest('Cannot remove the only remaining admin');
    }
  }

  await prisma.groupMember.delete({ where: { groupId_userId: { groupId, userId } } });
  res.status(204).send();
});

const deleteGroup = catchAsync(async (req, res) => {
  // Only the original creator may delete the group (stricter than "any admin").
  const group = await prisma.group.findUnique({ where: { id: req.params.groupId } });
  if (!group) throw ApiError.notFound('Group not found');
  if (group.createdBy !== req.user.id) {
    throw ApiError.forbidden('Only the group creator can delete this group');
  }

  // Cascades to members, expenses, splits, settlements via FK onDelete: Cascade.
  await prisma.group.delete({ where: { id: req.params.groupId } });
  res.status(204).send();
});

module.exports = { create, list, getOne, addMember, removeMember, deleteGroup };
