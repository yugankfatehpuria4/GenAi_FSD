const config = require('../config/env');
const { ZodError } = require('zod');

// 404 handler for unmatched routes.
function notFound(req, res, next) {
    res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

// Central error handler. Must be registered last (4 args so Express treats it as an error handler).
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
    // Zod validation errors → 400 with field-level details.
    if (err instanceof ZodError) {
        return res.status(400).json({
            message: 'Validation failed',
            errors: err.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
        });
    }

    // Multer upload errors (e.g. file too large).
    if (err.name === 'MulterError') {
        const message = err.code === 'LIMIT_FILE_SIZE'
            ? 'File is too large. Maximum size is 5MB.'
            : `Upload error: ${err.message}`;
        return res.status(400).json({ message });
    }

    // Mongoose duplicate-key (e.g. email/username already taken).
    if (err.code === 11000) {
        const field = Object.keys(err.keyValue || { field: '' })[0];
        return res.status(409).json({ message: `${field || 'Value'} already exists` });
    }

    // Mongoose validation errors.
    if (err.name === 'ValidationError') {
        return res.status(400).json({
            message: 'Validation failed',
            errors: Object.values(err.errors).map((e) => ({ field: e.path, message: e.message })),
        });
    }

    const statusCode = err.statusCode || 500;
    const message = err.isOperational || statusCode < 500 ? err.message : 'Internal server error';

    if (statusCode >= 500) {
        console.error('Unhandled error:', err);
    }

    res.status(statusCode).json({
        message,
        ...(config.isProduction ? {} : { stack: err.stack }),
    });
}

module.exports = { notFound, errorHandler };
