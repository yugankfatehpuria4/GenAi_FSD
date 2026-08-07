// Centralized environment configuration.
// Every process.env access lives here so the rest of the app stays portable
// across local, Docker, and hosted (Render/Railway) environments.

const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 3000,
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  googleGenAiApiKey: process.env.GOOGLE_GENAI_API_KEY,
  // Optional. When set, slow LaTeX compiles run on a BullMQ worker instead of
  // blocking the API event loop. Without it the app falls back to inline compiles.
  redisUrl: process.env.REDIS_URL || '',
  // Comma-separated list of allowed frontend origins.
  // Trailing slashes are stripped: browsers send Origin without one, so a
  // configured "https://app.vercel.app/" would never match and CORS would fail.
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean),
};

config.isProduction = config.nodeEnv === 'production';

// Fail fast on missing critical secrets instead of crashing mid-request later.
const required = ['mongoUri', 'jwtSecret', 'googleGenAiApiKey'];
const missing = required.filter((key) => !config[key]);
if (missing.length > 0) {
  const envNames = { mongoUri: 'MONGO_URI', jwtSecret: 'JWT_SECRET', googleGenAiApiKey: 'GOOGLE_GENAI_API_KEY' };
  console.error(`\n[config] Missing required environment variables: ${missing.map((k) => envNames[k]).join(', ')}`);
  console.error('[config] Copy .env.example to .env and fill in the values.\n');
  process.exit(1);
}

module.exports = config;
