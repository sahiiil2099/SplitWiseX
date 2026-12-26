const prisma = require('../config/prisma');
const ApiError = require('../utils/ApiError');
const catchAsync = require('../utils/catchAsync');
const { getPagination, buildMeta } = require('../utils/pagination');
const { calculateBalances } = require('../utils/balanceCalculator');
const { simplifySettlements } = require('../utils/settlementSimplifier');

async function loadGroupLedger(groupId) {
  const [members, expenses, settlements] = await prisma.$transaction([
    prisma.groupMember.findMany({ where: { groupId }, select: { userId: true } }),
    prisma.groupExpense.findMany({
      where: { groupId },
      include: { splits: { select: { userId: true, amount: true } } },
    }),
    prisma.settlement.findMany({ where: { groupId } }),
  ]);
  return { memberIds: members.map((m) => m.userId), expenses, settlements };
}

const getBalances = catchAsync(async (req, res) => {
  const ledger = await loadGroupLedger(req.params.groupId);
  const balances = calculateBalances(ledger);
  res.json({ balances });
});

const getSuggestions = catchAsync(async (req, res) => {
  const ledger = await loadGroupLedger(req.params.groupId);
  const balances = calculateBalances(ledger);
  const suggestions = simplifySettlements(balances);
  res.json({ suggestions });
});

// Records an actual payment between two members. A single atomic insert;
// wrapped in $transaction for consistency with validation-then-write pattern
// and to make future multi-row settlement batches easy to extend.
const create = catchAsync(async (req, res) => {
  const { groupId } = req.params;
  const { fromId, toId, amount } = req.body;

  if (fromId === toId) throw ApiError.badRequest('fromId and toId must differ');

  const members = await prisma.groupMember.findMany({
    where: { groupId, userId: { in: [fromId, toId] } },
  });
  if (members.length !== 2) {
    throw ApiError.badRequest('Both fromId and toId must be members of this group');
  }

  const settlement = await prisma.$transaction(async (tx) => {
    return tx.settlement.create({ data: { groupId, fromId, toId, amount } });
  });

  res.status(201).json({ settlement });
});

const list = catchAsync(async (req, res) => {
  const { groupId } = req.params;
  const pagination = getPagination(req.query);
  const where = { groupId };

  const [items, totalCount] = await prisma.$transaction([
    prisma.settlement.findMany({
      where,
      orderBy: { settledAt: 'desc' },
      skip: pagination.skip,
      take: pagination.take,
      include: {
        fromUser: { select: { id: true, name: true, email: true } },
        toUser: { select: { id: true, name: true, email: true } },
      },
    }),
    prisma.settlement.count({ where }),
  ]);

  res.json({ items, meta: buildMeta(pagination, totalCount) });
});

module.exports = { getBalances, getSuggestions, create, list };
