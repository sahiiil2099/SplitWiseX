require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/categories', require('./routes/category.routes'));
app.use('/api/transactions', require('./routes/transaction.routes'));
app.use('/api/groups', require('./routes/group.routes'));
app.use('/api/analytics', require('./routes/analytics.routes'));

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Centralized error handler. ApiError instances carry statusCode + optional
// field-level details; anything else (unexpected bugs, Prisma errors, etc.)
// falls back to a generic 500 so internals are never leaked to clients.
app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  if (statusCode >= 500) console.error(err);

  res.status(statusCode).json({
  error: statusCode >= 500
    ? 'Internal server error'
    : err.message || 'Request failed',
  ...(statusCode < 500 && err.details && { details: err.details }),
});
});

module.exports = app;
