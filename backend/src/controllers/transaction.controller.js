const prisma = require('../config/prisma');
const ApiError = require('../utils/ApiError');
const catchAsync = require('../utils/catchAsync');
const { getPagination, buildMeta } = require('../utils/pagination');

// List current user's transactions only. Supports filtering by type,
// category, and date range, plus pagination.
const list = catchAsync(async (req, res) => {
  const { type, categoryId, from, to } = req.query;
  const pagination = getPagination(req.query);

  const where = { userId: req.user.id };
  if (type) where.type = type;
  if (categoryId) where.categoryId = categoryId;
  if (from || to) {
    where.date = {};
    if (from) where.date.gte = new Date(from);
    if (to) where.date.lte = new Date(to);
  }

  const [items, totalCount] = await prisma.$transaction([
    prisma.transaction.findMany({
      where,
      orderBy: { date: 'desc' },
      skip: pagination.skip,
      take: pagination.take,
      include: { category: { select: { id: true, name: true } } },
    }),
    prisma.transaction.count({ where }),
  ]);

  res.json({ items, meta: buildMeta(pagination, totalCount) });
});

const create = catchAsync(async (req, res) => {
  const { type, amount, note, date, categoryId } = req.body;

  if (categoryId) {
    const category = await prisma.category.findUnique({ where: { id: categoryId } });
    if (!category || category.userId !== req.user.id) {
      throw ApiError.badRequest('Invalid categoryId');
    }
  }

  const transaction = await prisma.transaction.create({
    data: {
      userId: req.user.id,
      type,
      amount,
      note,
      date: date ? new Date(date) : undefined,
      categoryId: categoryId || null,
    },
  });

  res.status(201).json({ transaction });
});

async function loadOwnedTransaction(id, userId) {
  const transaction = await prisma.transaction.findUnique({ where: { id } });
  if (!transaction || transaction.userId !== userId) {
    // 404 rather than 403: don't reveal other users' transactions exist.
    throw ApiError.notFound('Transaction not found');
  }
  return transaction;
}

const update = catchAsync(async (req, res) => {
  await loadOwnedTransaction(req.params.id, req.user.id);

  const { type, amount, note, date, categoryId } = req.body;

  if (categoryId) {
    const category = await prisma.category.findUnique({ where: { id: categoryId } });
    if (!category || category.userId !== req.user.id) {
      throw ApiError.badRequest('Invalid categoryId');
    }
  }

  const transaction = await prisma.transaction.update({
    where: { id: req.params.id },
    data: {
      ...(type !== undefined && { type }),
      ...(amount !== undefined && { amount }),
      ...(note !== undefined && { note }),
      ...(date !== undefined && { date: new Date(date) }),
      ...(categoryId !== undefined && { categoryId: categoryId || null }),
    },
  });

  res.json({ transaction });
});

const remove = catchAsync(async (req, res) => {
  await loadOwnedTransaction(req.params.id, req.user.id);
  await prisma.transaction.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

module.exports = { list, create, update, remove };
