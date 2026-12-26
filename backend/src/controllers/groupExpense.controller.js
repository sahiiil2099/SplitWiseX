const prisma = require('../config/prisma');
const ApiError = require('../utils/ApiError');
const catchAsync = require('../utils/catchAsync');
const { getPagination, buildMeta } = require('../utils/pagination');
const { calculateEqualSplit, validateCustomSplit } = require('../utils/splitCalculator');

const expenseInclude = {
  payer: { select: { id: true, name: true, email: true } },
  splits: { include: { user: { select: { id: true, name: true, email: true } } } },
};

// Creates a group expense plus its per-member splits atomically: either
// both the expense row and every split row are written, or neither is.
const create = catchAsync(async (req, res) => {
  const { groupId } = req.params;
  const { description, amount, splitType = 'EQUAL', splits, date } = req.body;
  const paidBy = req.body.paidBy || req.user.id;

  const members = await prisma.groupMember.findMany({ where: { groupId } });
  const memberIds = members.map((m) => m.userId);

  if (!memberIds.includes(paidBy)) {
    throw ApiError.badRequest('paidBy must be a member of this group');
  }

  let resolvedSplits;
  if (splitType === 'CUSTOM') {
    resolvedSplits = validateCustomSplit(amount, splits, new Set(memberIds));
  } else {
    resolvedSplits = calculateEqualSplit(amount, memberIds);
  }

  const expense = await prisma.$transaction(async (tx) => {
    const created = await tx.groupExpense.create({
      data: {
        groupId,
        paidBy,
        description,
        amount,
        splitType,
        date: date ? new Date(date) : undefined,
      },
    });

    await tx.expenseSplit.createMany({
      data: resolvedSplits.map((s) => ({
        groupExpenseId: created.id,
        userId: s.userId,
        amount: s.amount,
      })),
    });

    return tx.groupExpense.findUnique({ where: { id: created.id }, include: expenseInclude });
  });

  res.status(201).json({ expense });
});

const list = catchAsync(async (req, res) => {
  const { groupId } = req.params;
  const pagination = getPagination(req.query);
  const where = { groupId };

  const [items, totalCount] = await prisma.$transaction([
    prisma.groupExpense.findMany({
      where,
      orderBy: { date: 'desc' },
      skip: pagination.skip,
      take: pagination.take,
      include: expenseInclude,
    }),
    prisma.groupExpense.count({ where }),
  ]);

  res.json({ items, meta: buildMeta(pagination, totalCount) });
});

const getOne = catchAsync(async (req, res) => {
  const expense = await prisma.groupExpense.findUnique({
    where: { id: req.params.expenseId },
    include: expenseInclude,
  });
  if (!expense || expense.groupId !== req.params.groupId) {
    throw ApiError.notFound('Expense not found');
  }
  res.json({ expense });
});

// Only the payer or a group admin may delete/edit an expense.
async function assertCanModify(expense, req) {
  if (expense.paidBy !== req.user.id && req.membership.role !== 'ADMIN') {
    throw ApiError.forbidden('Only the payer or a group admin can modify this expense');
  }
}

const remove = catchAsync(async (req, res) => {
  const expense = await prisma.groupExpense.findUnique({ where: { id: req.params.expenseId } });
  if (!expense || expense.groupId !== req.params.groupId) {
    throw ApiError.notFound('Expense not found');
  }
  await assertCanModify(expense, req);

  // ExpenseSplit rows cascade-delete via the schema's onDelete: Cascade.
  await prisma.groupExpense.delete({ where: { id: expense.id } });
  res.status(204).send();
});

module.exports = { create, list, getOne, remove };
