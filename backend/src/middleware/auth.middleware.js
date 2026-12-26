const jwt = require('jsonwebtoken');
const ApiError = require('../utils/ApiError');
const catchAsync = require('../utils/catchAsync');

// Verifies the Bearer JWT and attaches { id, email } to req.user.
// Any route behind this middleware can trust req.user.id as the
// authenticated user's id for ownership/authorization checks.
const requireAuth = catchAsync(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw ApiError.unauthorized('Missing or invalid Authorization header');
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.sub, email: payload.email };
    next();
  } catch (err) {
    throw ApiError.unauthorized('Invalid or expired token');
  }
});

module.exports = { requireAuth };
