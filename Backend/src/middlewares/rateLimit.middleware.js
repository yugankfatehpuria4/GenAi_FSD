const rateLimit = require('express-rate-limit');

// Protects auth endpoints from credential-stuffing / brute force.
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many attempts. Please try again in a few minutes.' },
});

// Protects the expensive AI endpoints (Gemini calls + LaTeX compile cost money/CPU).
const aiLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'AI generation limit reached. Please try again later.' },
});

module.exports = { authLimiter, aiLimiter };
