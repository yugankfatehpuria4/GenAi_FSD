const mockSessionModel = require("../models/mockSession.model");
const interviewReportModel = require("../models/interviewReport.model");
const { generateMockQuestions, scoreMockAnswer, generateMockSummary } = require("../services/mock.service");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");

/**
 * @description Start a new mock interview session and generate its questions.
 * Body: { role, jobDescription?, interviewReportId? }
 * If interviewReportId is given, pulls resume + JD from that (owned) report.
 */
const startMockSessionController = asyncHandler(async (req, res) => {
    let { role, jobDescription } = req.body;
    const { interviewReportId } = req.body;
    let resume = "Not provided";

    if (interviewReportId) {
        const report = await interviewReportModel.findOne({ _id: interviewReportId, user: req.user.id });
        if (!report) {
            throw new ApiError(404, "Referenced interview report not found.");
        }
        resume = report.resume || resume;
        jobDescription = jobDescription || report.jobDescription;
        role = role || report.title;
    }

    if (!role || !role.trim()) {
        throw new ApiError(400, "A target role is required to start a mock interview.");
    }

    const questions = await generateMockQuestions({
        role: role.trim(),
        jobDescription: jobDescription || "",
        resume,
    });

    if (!questions || questions.length === 0) {
        throw new ApiError(502, "Could not generate interview questions. Please try again.");
    }

    const session = await mockSessionModel.create({
        user: req.user.id,
        role: role.trim(),
        jobDescription: jobDescription || "",
        questions,
        answers: [],
        status: "in_progress",
    });

    // Don't leak idealPoints (the answer key) to the client during the interview.
    res.status(201).json({
        message: "Mock interview session started.",
        session: sanitizeForClient(session, { hideIdealPoints: true }),
    });
});

/**
 * @description Submit (spoken) answer for one question and get instant AI feedback.
 * Body: { questionIndex, transcript }
 */
const submitAnswerController = asyncHandler(async (req, res) => {
    const { sessionId } = req.params;
    const { questionIndex, transcript } = req.body;

    const session = await mockSessionModel.findOne({ _id: sessionId, user: req.user.id });
    if (!session) {
        throw new ApiError(404, "Mock session not found.");
    }
    if (session.status === "completed") {
        throw new ApiError(400, "This mock interview is already completed.");
    }

    const idx = Number(questionIndex);
    if (!Number.isInteger(idx) || idx < 0 || idx >= session.questions.length) {
        throw new ApiError(400, "Invalid question index.");
    }

    const question = session.questions[idx];
    const feedback = await scoreMockAnswer({
        role: session.role,
        question: question.question,
        category: question.category,
        idealPoints: question.idealPoints,
        transcript: transcript || "",
    });

    const answer = {
        questionIndex: idx,
        transcript: transcript || "",
        score: feedback.score,
        strengths: feedback.strengths,
        improvements: feedback.improvements,
        followUp: feedback.followUp,
        modelAnswer: feedback.modelAnswer,
    };

    // Upsert: replace any existing answer for this question index.
    const existing = session.answers.findIndex((a) => a.questionIndex === idx);
    if (existing >= 0) {
        session.answers[existing] = answer;
    } else {
        session.answers.push(answer);
    }
    await session.save();

    res.status(200).json({ message: "Answer scored.", feedback: answer });
});

/**
 * @description Finish the session: generate the overall summary and mark completed.
 */
const finishMockSessionController = asyncHandler(async (req, res) => {
    const { sessionId } = req.params;

    const session = await mockSessionModel.findOne({ _id: sessionId, user: req.user.id });
    if (!session) {
        throw new ApiError(404, "Mock session not found.");
    }

    if (session.status !== "completed") {
        const summary = await generateMockSummary({ role: session.role, answers: session.answers });
        session.overallScore = summary.overallScore;
        session.summary = summary.summary;
        session.keyStrengths = summary.keyStrengths;
        session.keyImprovements = summary.keyImprovements;
        session.status = "completed";
        await session.save();
    }

    res.status(200).json({
        message: "Mock interview completed.",
        session: sanitizeForClient(session),
    });
});

/**
 * @description List the logged-in user's mock sessions (compact).
 */
const listMockSessionsController = asyncHandler(async (req, res) => {
    const sessions = await mockSessionModel
        .find({ user: req.user.id })
        .sort({ createdAt: -1 })
        .select("role status overallScore createdAt questions");

    const compact = sessions.map((s) => ({
        _id: s._id,
        role: s.role,
        status: s.status,
        overallScore: s.overallScore,
        questionCount: s.questions.length,
        createdAt: s.createdAt,
    }));

    res.status(200).json({ message: "Mock sessions fetched.", sessions: compact });
});

/**
 * @description Get a single mock session owned by the user.
 */
const getMockSessionController = asyncHandler(async (req, res) => {
    const { sessionId } = req.params;
    const session = await mockSessionModel.findOne({ _id: sessionId, user: req.user.id });
    if (!session) {
        throw new ApiError(404, "Mock session not found.");
    }
    // Hide idealPoints only while the interview is still in progress.
    res.status(200).json({
        message: "Mock session fetched.",
        session: sanitizeForClient(session, { hideIdealPoints: session.status !== "completed" }),
    });
});

// Strip answer-key data from questions before sending to the client mid-interview.
function sanitizeForClient(sessionDoc, { hideIdealPoints = false } = {}) {
    const s = sessionDoc.toObject ? sessionDoc.toObject() : sessionDoc;
    if (hideIdealPoints && Array.isArray(s.questions)) {
        s.questions = s.questions.map(({ question, category }) => ({ question, category }));
    }
    return s;
}

module.exports = {
    startMockSessionController,
    submitAnswerController,
    finishMockSessionController,
    listMockSessionsController,
    getMockSessionController,
};
