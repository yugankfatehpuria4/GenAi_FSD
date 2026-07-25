module.exports = {
    testEnvironment: 'node',
    setupFiles: ['<rootDir>/tests/setupEnv.js'],
    testMatch: ['<rootDir>/tests/**/*.test.js'],
    testTimeout: 30000,
    collectCoverageFrom: [
        'src/**/*.js',
        '!src/config/**',
    ],
};
