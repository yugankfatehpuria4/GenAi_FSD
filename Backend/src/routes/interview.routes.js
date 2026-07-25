const express = require('express');
const authMiddleware = require('../middlewares/auth.middleware');
const interviewController = require('../controllers/interview.controller');
const upload = require('../middlewares/file.middleware');
const { aiLimiter } = require('../middlewares/rateLimit.middleware');

const interviewRouter = express.Router();

// Report generation — streaming (preferred) and non-streaming variants.
interviewRouter.post("/stream", authMiddleware, aiLimiter, upload.single('resume'), interviewController.streamInterviewReportController);
interviewRouter.post("/", authMiddleware, aiLimiter, upload.single('resume'), interviewController.generateInterViewReportController);

// Resume PDF — queued build (non-blocking) plus the direct/inline fallback.
interviewRouter.post("/resume/pdf/:interviewReportId", authMiddleware, aiLimiter, interviewController.queueResumePdfController);
interviewRouter.get("/resume/job/:jobId", authMiddleware, interviewController.getResumePdfJobController);
interviewRouter.get("/resume/pdf/:interviewReportId", authMiddleware, aiLimiter, interviewController.generateResumePdfController);

interviewRouter.get("/", authMiddleware, interviewController.getAllInterviewReportsController);
// Keep the params route last so it doesn't shadow the literal paths above.
interviewRouter.get("/:interviewId", authMiddleware, interviewController.getInterviewReportByIdController);

module.exports = interviewRouter;
