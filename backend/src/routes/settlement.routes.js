const { Router } = require('express');
const { body, param } = require('express-validator');
const validate = require('../middleware/validate.middleware');
const { requireGroupMember } = require('../middleware/groupAuth.middleware');
const ctrl = require('../controllers/settlement.controller');

const router = Router({ mergeParams: true });

router.use([param('groupId').isUUID()], validate, requireGroupMember);

router.get('/balances', ctrl.getBalances);
router.get('/suggestions', ctrl.getSuggestions);
router.get('/', ctrl.list);

router.post(
  '/',
  [
    body('fromId').isUUID(),
    body('toId').isUUID(),
    body('amount').isInt({ min: 1 }).withMessage('amount must be a positive integer (paise)'),
  ],
  validate,
  ctrl.create
);

module.exports = router;
