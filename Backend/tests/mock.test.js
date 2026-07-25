// Ownership + answer-key-leak tests for the voice mock interview feature.

jest.mock('../src/services/mock.service', () => ({
    generateMockQuestions: jest.fn().mockResolvedValue([
        { question: 'Explain the event loop.', category: 'technical', idealPoints: ['SECRET ANSWER KEY'] },
        { question: 'Tell me about a conflict.', category: 'behavioral', idealPoints: ['STAR method'] },
    ]),
    scoreMockAnswer: jest.fn().mockResolvedValue({
        score: 78,
        strengths: ['Clear structure'],
        improvements: ['Add a concrete example'],
        followUp: 'How would that scale?',
        modelAnswer: 'A strong answer would...',
    }),
    generateMockSummary: jest.fn().mockResolvedValue({
        overallScore: 75,
        summary: 'Solid performance overall.',
        keyStrengths: ['Communication'],
        keyImprovements: ['Depth on internals'],
    }),
}));

const request = require('supertest');
const app = require('../src/app');
const { connect, closeDatabase, clearDatabase } = require('./helpers/db');

beforeAll(connect);
afterEach(clearDatabase);
afterAll(closeDatabase);

async function makeUser(suffix) {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send({
        username: `user${suffix}`,
        email: `user${suffix}@example.com`,
        password: 'securepass123',
    });
    return agent;
}

describe('Mock interview sessions', () => {
    it('starts a session without leaking the answer key to the client', async () => {
        const agent = await makeUser('alice');

        const res = await agent.post('/api/mock/start').send({ role: 'Frontend Engineer' });

        expect(res.status).toBe(201);
        expect(res.body.session.questions).toHaveLength(2);
        // idealPoints are the grading rubric — they must be hidden mid-interview.
        expect(res.body.session.questions[0].idealPoints).toBeUndefined();
        expect(JSON.stringify(res.body)).not.toContain('SECRET ANSWER KEY');
    });

    it('requires a role', async () => {
        const agent = await makeUser('alice');
        const res = await agent.post('/api/mock/start').send({});
        expect(res.status).toBe(400);
    });

    it('scores a submitted answer', async () => {
        const agent = await makeUser('alice');
        const start = await agent.post('/api/mock/start').send({ role: 'Frontend Engineer' });

        const res = await agent
            .post(`/api/mock/${start.body.session._id}/answer`)
            .send({ questionIndex: 0, transcript: 'The event loop processes the callback queue.' });

        expect(res.status).toBe(200);
        expect(res.body.feedback.score).toBe(78);
        expect(res.body.feedback.improvements).toContain('Add a concrete example');
    });

    it('rejects an out-of-range question index', async () => {
        const agent = await makeUser('alice');
        const start = await agent.post('/api/mock/start').send({ role: 'Frontend Engineer' });

        const res = await agent
            .post(`/api/mock/${start.body.session._id}/answer`)
            .send({ questionIndex: 99, transcript: 'anything' });

        expect(res.status).toBe(400);
    });

    it("blocks access to another user's mock session", async () => {
        const alice = await makeUser('alice');
        const bob = await makeUser('bob');
        const start = await alice.post('/api/mock/start').send({ role: 'Frontend Engineer' });
        const sessionId = start.body.session._id;

        expect((await bob.get(`/api/mock/${sessionId}`)).status).toBe(404);
        expect((await bob.post(`/api/mock/${sessionId}/answer`).send({ questionIndex: 0, transcript: 'x' })).status).toBe(404);
        expect((await bob.post(`/api/mock/${sessionId}/finish`)).status).toBe(404);
    });

    it('finishes a session and returns an overall report', async () => {
        const agent = await makeUser('alice');
        const start = await agent.post('/api/mock/start').send({ role: 'Frontend Engineer' });
        const sessionId = start.body.session._id;

        await agent.post(`/api/mock/${sessionId}/answer`).send({ questionIndex: 0, transcript: 'An answer.' });
        const res = await agent.post(`/api/mock/${sessionId}/finish`);

        expect(res.status).toBe(200);
        expect(res.body.session.status).toBe('completed');
        expect(res.body.session.overallScore).toBe(75);
    });

    it('rejects submitting an answer to a completed session', async () => {
        const agent = await makeUser('alice');
        const start = await agent.post('/api/mock/start').send({ role: 'Frontend Engineer' });
        const sessionId = start.body.session._id;
        await agent.post(`/api/mock/${sessionId}/finish`);

        const res = await agent
            .post(`/api/mock/${sessionId}/answer`)
            .send({ questionIndex: 0, transcript: 'late answer' });

        expect(res.status).toBe(400);
    });
});
