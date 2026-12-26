const { Router } = require('express');
const { body, param } = require('express-validator');
const validate = require('../middleware/validate.middleware');
const { requireAuth } = require('../middleware/auth.middleware');
const ctrl = require('../controllers/category.controller');

const router = Router();
router.use(requireAuth);

router.get('/', ctrl.list);

router.post(
  '/',
  [body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 100 })],
  validate,
  ctrl.create
);

router.put(
  '/:id',
  [param('id').isUUID(), body('name').trim().notEmpty().isLength({ max: 100 })],
  validate,
  ctrl.update
);

router.delete('/:id', [param('id').isUUID()], validate, ctrl.remove);

module.exports = router;
