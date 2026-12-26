const { Router } = require('express');
const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate.middleware');
const { requireAuth } = require('../middleware/auth.middleware');
const ctrl = require('../controllers/transaction.controller');

const router = Router();
router.use(requireAuth);

const amountRule = body('amount')
  .isInt({ min: 1 })
  .withMessage('Amount must be a positive integer (paise)');

router.get(
  '/',
  [
    query('type').optional().isIn(['INCOME', 'EXPENSE']),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1 }),
  ],
  validate,
  ctrl.list
);

router.post(
  '/',
  [
    body('type').isIn(['INCOME', 'EXPENSE']).withMessage('type must be INCOME or EXPENSE'),
    amountRule,
    body('note').optional().isString().isLength({ max: 500 }),
    body('date').optional().isISO8601(),
    body('categoryId').optional().isUUID(),
  ],
  validate,
  ctrl.create
);

router.put(
  '/:id',
  [
    param('id').isUUID(),
    body('type').optional().isIn(['INCOME', 'EXPENSE']),
    body('amount').optional().isInt({ min: 1 }),
    body('note').optional().isString().isLength({ max: 500 }),
    body('date').optional().isISO8601(),
    body('categoryId').optional().isUUID(),
  ],
  validate,
  ctrl.update
);

router.delete('/:id', [param('id').isUUID()], validate, ctrl.remove);

module.exports = router;
