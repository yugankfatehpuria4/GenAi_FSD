const pdfParse = require("pdf-parse")
const { generateInterviewReport, generateResumePdf } = require("../services/ai.service")
const interviewReportModel = require("../models/interviewReport.model")
const asyncHandler = require("../utils/asyncHandler")
const ApiError = require("../utils/ApiError")

/**
 * @description Generate an interview report from self description, resume and job description.
 */
const generateInterViewReportController = asyncHandler(async (req, res) => {
    let resumeText = "Not provided";
    if (req.file) {
        const resumeContent = await (new pdfParse.PDFParse(Uint8Array.from(req.file.buffer))).getText();
        resumeText = resumeContent.text;
    }

    const { selfDescription, jobDescription } = req.body;

    // Require at least one source of candidate info.
    if ((!selfDescription || !selfDescription.trim()) && resumeText === "Not provided") {
        throw new ApiError(400, "Please provide a resume or a self description.");
    }
    if (!jobDescription || !jobDescription.trim()) {
        throw new ApiError(400, "A job description is required.");
    }

    const interViewReportByAi = await generateInterviewReport({
        resume: resumeText,
        selfDescription: selfDescription || "Not provided",
        jobDescription: jobDescription || ""
    });

    const interviewReport = await interviewReportModel.create({
        user: req.user.id,
        resume: resumeText,
        selfDescription: selfDescription || "Not provided",
        jobDescription: jobDescription || "",
        ...interViewReportByAi
    });

    res.status(201).json({
        message: "Interview report generated successfully.",
        interviewReport
    });
});

/**
 * @description Get a single interview report owned by the logged-in user.
 */
const getInterviewReportByIdController = asyncHandler(async (req, res) => {
    const { interviewId } = req.params;

    const interviewReport = await interviewReportModel.findOne({ _id: interviewId, user: req.user.id });
    if (!interviewReport) {
        throw new ApiError(404, "Interview report not found.");
    }

    res.status(200).json({
        message: "Interview report fetched successfully.",
        interviewReport
    });
});

/**
 * @description Get all interview reports of the logged-in user (list view).
 */
const getAllInterviewReportsController = asyncHandler(async (req, res) => {
    const interviewReports = await interviewReportModel
        .find({ user: req.user.id })
        .sort({ createdAt: -1 })
        .select("-resume -selfDescription -jobDescription -__v -technicalQuestions -behavioralQuestions -skillGaps -preparationPlan");

    res.status(200).json({
        message: "Interview reports fetched successfully.",
        interviewReports
    });
});

/**
 * @description Generate an ATS-optimized resume PDF for a report owned by the user.
 */
const generateResumePdfController = asyncHandler(async (req, res) => {
    const { interviewReportId } = req.params;

    // Ownership check (fixes IDOR): scope the lookup to the authenticated user.
    const interviewReport = await interviewReportModel.findOne({
        _id: interviewReportId,
        user: req.user.id,
    });
    if (!interviewReport) {
        throw new ApiError(404, "Interview report not found.");
    }

    const { resume, jobDescription, selfDescription } = interviewReport;
    const pdfBuffer = await generateResumePdf({ resume, jobDescription, selfDescription });

    res.set({
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename=resume_${interviewReportId}.pdf`
    });
    res.send(pdfBuffer);
});

module.exports = {
    generateInterViewReportController,
    getInterviewReportByIdController,
    getAllInterviewReportsController,
    generateResumePdfController
};
