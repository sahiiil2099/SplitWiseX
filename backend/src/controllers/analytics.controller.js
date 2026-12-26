const prisma = require('../config/prisma');
const ApiError = require('../utils/ApiError');
const catchAsync = require('../utils/catchAsync');

// Monthly summary: total income, total expense, net, and a per-category
// breakdown of expenses for the given month/year (defaults to current).
const monthly = catchAsync(async (req, res) => {
  const now = new Date();
  const year = parseInt(req.query.year, 10) || now.getUTCFullYear();
  const month = parseInt(req.query.month, 10) || now.getUTCMonth() + 1; // 1-12

  if (month < 1 || month > 12) throw ApiError.badRequest('month must be between 1 and 12');

  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 1));

  const transactions = await prisma.transaction.findMany({
    where: { userId: req.user.id, date: { gte: start, lt: end } },
    include: { category: { select: { id: true, name: true } } },
  });

  let totalIncome = 0;
  let totalExpense = 0;
  const byCategory = {};

  for (const t of transactions) {
    if (t.type === 'INCOME') {
      totalIncome += t.amount;
    } else {
      totalExpense += t.amount;
      const key = t.category ? t.category.name : 'Uncategorized';
      byCategory[key] = (byCategory[key] || 0) + t.amount;
    }
  }

  res.json({
    year,
    month,
    totalIncome,
    totalExpense,
    net: totalIncome - totalExpense,
    expenseByCategory: Object.entries(byCategory).map(([category, amount]) => ({
      category,
      amount,
    })),
  });
});

// Overall lifetime totals plus a trailing 6-month trend, useful for the
// dashboard's headline numbers and a simple trend chart.
const summary = catchAsync(async (req, res) => {
  const [incomeAgg, expenseAgg] = await prisma.$transaction([
    prisma.transaction.aggregate({
      where: { userId: req.user.id, type: 'INCOME' },
      _sum: { amount: true },
    }),
    prisma.transaction.aggregate({
      where: { userId: req.user.id, type: 'EXPENSE' },
      _sum: { amount: true },
    }),
  ]);

  const totalIncome = incomeAgg._sum.amount || 0;
  const totalExpense = expenseAgg._sum.amount || 0;

  const now = new Date();
  const months = [];
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    months.push({ year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 });
  }

  const trend = [];
  for (const { year, month } of months) {
    const start = new Date(Date.UTC(year, month - 1, 1));
    const end = new Date(Date.UTC(year, month, 1));
    const rows = await prisma.transaction.findMany({
      where: { userId: req.user.id, date: { gte: start, lt: end } },
      select: { type: true, amount: true },
    });
    const income = rows.filter((r) => r.type === 'INCOME').reduce((s, r) => s + r.amount, 0);
    const expense = rows.filter((r) => r.type === 'EXPENSE').reduce((s, r) => s + r.amount, 0);
    trend.push({ year, month, income, expense });
  }

  res.json({
    totalIncome,
    totalExpense,
    net: totalIncome - totalExpense,
    monthlyTrend: trend,
  });
});

module.exports = { monthly, summary };
