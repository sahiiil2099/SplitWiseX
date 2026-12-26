const prisma = require('../config/prisma');
const ApiError = require('../utils/ApiError');
const catchAsync = require('../utils/catchAsync');

const list = catchAsync(async (req, res) => {
  const categories = await prisma.category.findMany({
    where: { userId: req.user.id },
    orderBy: { name: 'asc' },
  });
  res.json({ categories });
});

const create = catchAsync(async (req, res) => {
  const { name } = req.body;

  const existing = await prisma.category.findUnique({
    where: { userId_name: { userId: req.user.id, name } },
  });
  if (existing) throw ApiError.conflict('Category already exists');

  const category = await prisma.category.create({
    data: { userId: req.user.id, name },
  });
  res.status(201).json({ category });
});

async function loadOwnedCategory(id, userId) {
  const category = await prisma.category.findUnique({ where: { id } });
  if (!category || category.userId !== userId) {
    throw ApiError.notFound('Category not found');
  }
  return category;
}

const update = catchAsync(async (req, res) => {
  await loadOwnedCategory(req.params.id, req.user.id);
  const { name } = req.body;

  const category = await prisma.category
    .update({ where: { id: req.params.id }, data: { name } })
    .catch(() => {
      throw ApiError.conflict('A category with this name already exists');
    });

  res.json({ category });
});

const remove = catchAsync(async (req, res) => {
  await loadOwnedCategory(req.params.id, req.user.id);
  // Transactions referencing this category keep existing via onDelete: SetNull.
  await prisma.category.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

module.exports = { list, create, update, remove };
