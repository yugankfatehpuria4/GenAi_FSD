// Runs a Zod schema against req.body and replaces it with the parsed (typed, trimmed) result.
// Any ZodError propagates to the central error handler, which formats field-level messages.
const validate = (schema) => (req, res, next) => {
    req.body = schema.parse(req.body);
    next();
};

module.exports = validate;
