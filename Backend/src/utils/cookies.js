const config = require('../config/env');

// Single source of truth for auth-cookie flags.
// - httpOnly: JS (and any XSS payload) cannot read the token
// - secure: only sent over HTTPS in production
// - sameSite: CSRF mitigation; 'none' needed for cross-site cookies in prod (requires secure)
function authCookieOptions() {
    return {
        httpOnly: true,
        secure: config.isProduction,
        sameSite: config.isProduction ? 'none' : 'lax',
        maxAge: 24 * 60 * 60 * 1000, // 1 day, matches JWT expiry
    };
}

module.exports = { authCookieOptions };
