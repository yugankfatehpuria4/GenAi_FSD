const request = require('supertest');
const app = require('../src/app');
const { connect, closeDatabase, clearDatabase } = require('./helpers/db');

beforeAll(connect);
afterEach(clearDatabase);
afterAll(closeDatabase);

const validUser = {
    username: 'testuser',
    email: 'test@example.com',
    password: 'securepass123',
};

describe('POST /api/auth/register', () => {
    it('registers a valid user and sets an httpOnly auth cookie', async () => {
        const res = await request(app).post('/api/auth/register').send(validUser);

        expect(res.status).toBe(201);
        expect(res.body.user).toMatchObject({
            username: validUser.username,
            email: validUser.email,
        });
        // The password hash must never leave the server.
        expect(res.body.user.password).toBeUndefined();

        const cookie = res.headers['set-cookie'][0];
        expect(cookie).toMatch(/token=/);
        // Guards the XSS fix: JS in the browser must not be able to read the token.
        expect(cookie).toMatch(/HttpOnly/i);
        expect(cookie).toMatch(/SameSite/i);
    });

    it('rejects an invalid email address', async () => {
        const res = await request(app)
            .post('/api/auth/register')
            .send({ ...validUser, email: 'not-an-email' });

        expect(res.status).toBe(400);
        expect(res.body.message).toBe('Validation failed');
        expect(res.body.errors[0].field).toBe('email');
    });

    it('rejects a password shorter than 8 characters', async () => {
        const res = await request(app)
            .post('/api/auth/register')
            .send({ ...validUser, password: 'short' });

        expect(res.status).toBe(400);
        expect(res.body.errors[0].field).toBe('password');
    });

    it('rejects a duplicate email', async () => {
        await request(app).post('/api/auth/register').send(validUser);
        const res = await request(app)
            .post('/api/auth/register')
            .send({ ...validUser, username: 'different' });

        expect(res.status).toBe(409);
    });
});

describe('POST /api/auth/login', () => {
    beforeEach(async () => {
        await request(app).post('/api/auth/register').send(validUser);
    });

    it('logs in with correct credentials', async () => {
        const res = await request(app)
            .post('/api/auth/login')
            .send({ email: validUser.email, password: validUser.password });

        expect(res.status).toBe(200);
        expect(res.body.user.email).toBe(validUser.email);
    });

    it('rejects a wrong password', async () => {
        const res = await request(app)
            .post('/api/auth/login')
            .send({ email: validUser.email, password: 'wrongpassword' });

        expect(res.status).toBe(401);
    });

    it('returns an identical error for unknown emails (no user enumeration)', async () => {
        const wrongPassword = await request(app)
            .post('/api/auth/login')
            .send({ email: validUser.email, password: 'wrongpassword' });
        const unknownEmail = await request(app)
            .post('/api/auth/login')
            .send({ email: 'nobody@example.com', password: 'wrongpassword' });

        expect(unknownEmail.status).toBe(wrongPassword.status);
        expect(unknownEmail.body.message).toBe(wrongPassword.body.message);
    });
});

describe('GET /api/auth/get-me', () => {
    it('rejects an unauthenticated request', async () => {
        const res = await request(app).get('/api/auth/get-me');
        expect(res.status).toBe(401);
    });

    it('returns the current user when authenticated', async () => {
        const agent = request.agent(app);
        await agent.post('/api/auth/register').send(validUser);

        const res = await agent.get('/api/auth/get-me');
        expect(res.status).toBe(200);
        expect(res.body.user.email).toBe(validUser.email);
    });

    it('rejects a blacklisted token after logout', async () => {
        const agent = request.agent(app);
        await agent.post('/api/auth/register').send(validUser);
        await agent.get('/api/auth/logout');

        const res = await agent.get('/api/auth/get-me');
        expect(res.status).toBe(401);
    });
});
