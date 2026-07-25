// Regression tests for the ownership (IDOR) fixes.
//
// The resume-PDF route originally used findById() with no user filter, which let
// any logged-in user download another user's resume. These tests lock that shut.

// The PDF route calls the AI + Tectonic; stub the service so tests stay fast and
// offline. If the ownership check ever regresses, the stub would be reached and
// the assertion on the 404 would fail loudly.
jest.mock('../src/services/ai.service', () => ({
    generateInterviewReport: jest.fn(),
    generateInterviewReportStream: jest.fn(),
    generateResumePdf: jest.fn().mockResolvedValue(Buffer.from('%PDF-1.4 fake')),
    compileLatexToPdf: jest.fn(),
    cleanLatexString: jest.fn((s) => s),
}));

const request = require('supertest');
const app = require('../src/app');
const interviewReportModel = require('../src/models/interviewReport.model');
const { connect, closeDatabase, clearDatabase } = require('./helpers/db');

beforeAll(connect);
afterEach(clearDatabase);
afterAll(closeDatabase);

// Registers a user and returns an agent with their session cookie.
async function makeUser(suffix) {
    const agent = request.agent(app);
    const res = await agent.post('/api/auth/register').send({
        username: `user${suffix}`,
        email: `user${suffix}@example.com`,
        password: 'securepass123',
    });
    return { agent, userId: res.body.user.id };
}

async function seedReport(userId, title) {
    return interviewReportModel.create({
        user: userId,
        title,
        jobDescription: 'Senior Frontend Engineer',
        resume: 'CONFIDENTIAL RESUME TEXT',
        selfDescription: 'Experienced developer',
        matchScore: 82,
        technicalQuestions: [],
        behavioralQuestions: [],
        skillGaps: [],
        preparationPlan: [],
    });
}

describe('Interview report ownership', () => {
    it("blocks reading another user's report", async () => {
        const alice = await makeUser('alice');
        const bob = await makeUser('bob');
        const report = await seedReport(alice.userId, "Alice's Report");

        const res = await bob.agent.get(`/api/interview/${report._id}`);
        expect(res.status).toBe(404);
    });

    it('allows the owner to read their own report', async () => {
        const alice = await makeUser('alice');
        const report = await seedReport(alice.userId, "Alice's Report");

        const res = await alice.agent.get(`/api/interview/${report._id}`);
        expect(res.status).toBe(200);
        expect(res.body.interviewReport.title).toBe("Alice's Report");
    });

    it("blocks downloading another user's resume PDF (IDOR regression)", async () => {
        const alice = await makeUser('alice');
        const bob = await makeUser('bob');
        const report = await seedReport(alice.userId, "Alice's Report");

        const res = await bob.agent.get(`/api/interview/resume/pdf/${report._id}`);
        expect(res.status).toBe(404);
        // Bob must never receive PDF bytes.
        expect(res.headers['content-type']).not.toMatch(/application\/pdf/);
    });

    it("blocks queueing a resume build for another user's report", async () => {
        const alice = await makeUser('alice');
        const bob = await makeUser('bob');
        const report = await seedReport(alice.userId, "Alice's Report");

        const res = await bob.agent.post(`/api/interview/resume/pdf/${report._id}`);
        expect(res.status).toBe(404);
    });

    it('only lists reports belonging to the requesting user', async () => {
        const alice = await makeUser('alice');
        const bob = await makeUser('bob');
        await seedReport(alice.userId, "Alice's Report");
        await seedReport(bob.userId, "Bob's Report");

        const res = await bob.agent.get('/api/interview');
        expect(res.status).toBe(200);
        expect(res.body.interviewReports).toHaveLength(1);
        expect(res.body.interviewReports[0].title).toBe("Bob's Report");
    });

    it('requires authentication on every interview route', async () => {
        const routes = [
            ['get', '/api/interview'],
            ['get', '/api/interview/507f1f77bcf86cd799439011'],
            ['get', '/api/interview/resume/pdf/507f1f77bcf86cd799439011'],
            ['post', '/api/interview/resume/pdf/507f1f77bcf86cd799439011'],
        ];

        for (const [method, path] of routes) {
            const res = await request(app)[method](path);
            expect(res.status).toBe(401);
        }
    });
});
