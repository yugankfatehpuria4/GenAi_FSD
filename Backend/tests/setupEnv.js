// Environment stubs loaded before any module (including src/config/env.js) is
// imported, so config validation passes without a real .env during tests.
process.env.NODE_ENV = 'test';
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/test-placeholder';
process.env.JWT_SECRET = 'test-jwt-secret-not-used-in-production';
process.env.GOOGLE_GENAI_API_KEY = 'test-api-key';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';
delete process.env.REDIS_URL; // force inline (no-queue) code paths in tests
