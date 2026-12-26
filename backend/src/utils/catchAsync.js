// Wraps an async controller/middleware so rejected promises reach
// the centralized error handler instead of crashing the process.
module.exports = function catchAsync(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
