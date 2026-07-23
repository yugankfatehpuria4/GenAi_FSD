// Lightweight typed error so controllers can throw meaningful HTTP errors
// that the central error handler turns into clean JSON responses.
class ApiError extends Error {
    constructor(statusCode, message) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = true;
    }
}

module.exports = ApiError;
