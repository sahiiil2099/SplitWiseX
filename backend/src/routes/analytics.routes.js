const { Router } = require('express');
const { query } = require('express-validator');
const validate = require('../middleware/validate.middleware');
const { requireAuth } = require('../middleware/auth.middleware');
const ctrl = require('../controllers/analytics.controller');

const router = Router();
router.use(requireAuth);

router.get(
  '/monthly',
  [query('year').optional().isInt({ min: 2000 }), query('month').optional().isInt({ min: 1, max: 12 })],
  validate,
  ctrl.monthly
);

router.get('/summary', ctrl.summary);

module.exports = router;
