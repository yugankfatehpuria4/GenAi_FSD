const express = require('express');
const authMiddleware = require('../middlewares/auth.middleware');
const interviewController = require('../controllers/interview.controller');
const upload = require('../middlewares/file.middleware');
const { aiLimiter } = require('../middlewares/rateLimit.middleware');

const interviewRouter = express.Router();

interviewRouter.post("/", authMiddleware, aiLimiter, upload.single('resume'), interviewController.generateInterViewReportController);
interviewRouter.get("/", authMiddleware, interviewController.getAllInterviewReportsController);
interviewRouter.get("/:interviewId", authMiddleware, interviewController.getInterviewReportByIdController);
interviewRouter.get("/resume/pdf/:interviewReportId", authMiddleware, aiLimiter, interviewController.generateResumePdfController);

module.exports = interviewRouter;
