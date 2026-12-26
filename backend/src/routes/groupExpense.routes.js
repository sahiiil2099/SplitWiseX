const { Router } = require('express');
const { body, param } = require('express-validator');
const validate = require('../middleware/validate.middleware');
const { requireGroupMember } = require('../middleware/groupAuth.middleware');
const ctrl = require('../controllers/groupExpense.controller');

// mergeParams lets this router read :groupId from the parent router.
const router = Router({ mergeParams: true });

// Every expense route requires the caller to be a member of the group.
router.use(
  [param('groupId').isUUID()],
  validate,
  requireGroupMember
);

router.get('/', ctrl.list);

router.post(
  '/',
  [
    body('description').trim().notEmpty().isLength({ max: 255 }),
    body('amount').isInt({ min: 1 }).withMessage('amount must be a positive integer (paise)'),
    body('splitType').optional().isIn(['EQUAL', 'CUSTOM']),
    body('paidBy').optional().isUUID(),
    body('date').optional().isISO8601(),
    body('splits').optional().isArray(),
  ],
  validate,
  ctrl.create
);

router.get('/:expenseId', [param('expenseId').isUUID()], validate, ctrl.getOne);
router.delete('/:expenseId', [param('expenseId').isUUID()], validate, ctrl.remove);

module.exports = router;
