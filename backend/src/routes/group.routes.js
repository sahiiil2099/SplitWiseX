const { Router } = require('express');
const { body, param } = require('express-validator');
const validate = require('../middleware/validate.middleware');
const { requireAuth } = require('../middleware/auth.middleware');
const { requireGroupMember, requireGroupAdmin } = require('../middleware/groupAuth.middleware');
const ctrl = require('../controllers/group.controller');
const expenseRoutes = require('./groupExpense.routes');
const settlementRoutes = require('./settlement.routes');

const router = Router();
router.use(requireAuth);

router.post('/', [body('name').trim().notEmpty().isLength({ max: 100 })], validate, ctrl.create);
router.get('/', ctrl.list);

router.get('/:groupId', [param('groupId').isUUID()], validate, requireGroupMember, ctrl.getOne);

router.post(
  '/:groupId/members',
  [param('groupId').isUUID(), body('email').isEmail().normalizeEmail()],
  validate,
  requireGroupMember,
  requireGroupAdmin,
  ctrl.addMember
);

router.delete(
  '/:groupId/members/:userId',
  [param('groupId').isUUID(), param('userId').isUUID()],
  validate,
  requireGroupMember,
  requireGroupAdmin,
  ctrl.removeMember
);

router.delete(
  '/:groupId',
  [param('groupId').isUUID()],
  validate,
  requireGroupMember,
  ctrl.deleteGroup
);

// Nested resources, both already behind requireAuth above.
router.use('/:groupId/expenses', expenseRoutes);
router.use('/:groupId/settlements', settlementRoutes);

module.exports = router;
