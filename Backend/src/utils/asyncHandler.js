// Wraps an async route handler so any thrown/rejected error is forwarded to the
// central error middleware instead of crashing the process with an unhandled rejection.
const asyncHandler = (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
