const pdfParse = require("pdf-parse")
const { generateInterviewReport, generateInterviewReportStream, generateResumePdf } = require("../services/ai.service")
const { isQueueEnabled, enqueueResumePdf, getResumePdfJob } = require("../services/pdf.queue")
const interviewReportModel = require("../models/interviewReport.model")
const asyncHandler = require("../utils/asyncHandler")
const ApiError = require("../utils/ApiError")

// Extracts resume text from an uploaded PDF, or returns the default placeholder.
async function extractResumeText(file) {
    if (!file) return "Not provided";
    const parsed = await (new pdfParse.PDFParse(Uint8Array.from(file.buffer))).getText();
    return parsed.text;
}

/**
 * @description Generate an interview report from self description, resume and job description.
 */
const generateInterViewReportController = asyncHandler(async (req, res) => {
    const resumeText = await extractResumeText(req.file);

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
 * @description Same as generateInterViewReport, but streams progress to the client
 * as Server-Sent Events so the UI shows real stages instead of a fake spinner.
 *
 * Event types: `stage` (human-readable step), `delta` (bytes received so far),
 * `done` (the saved report), `error` (message).
 */
const streamInterviewReportController = asyncHandler(async (req, res) => {
    // SSE headers. Disable proxy buffering so chunks arrive immediately.
    res.writeHead(200, {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
    });

    const send = (event, data) => {
        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    // If the user navigates away, stop doing work on their behalf.
    let aborted = false;
    req.on("close", () => { aborted = true; });

    try {
        send("stage", { message: "Reading your resume..." });
        const resumeText = await extractResumeText(req.file);

        const { selfDescription, jobDescription } = req.body;
        if ((!selfDescription || !selfDescription.trim()) && resumeText === "Not provided") {
            send("error", { message: "Please provide a resume or a self description." });
            return res.end();
        }
        if (!jobDescription || !jobDescription.trim()) {
            send("error", { message: "A job description is required." });
            return res.end();
        }

        send("stage", { message: "Matching your profile against the job description..." });

        const report = await generateInterviewReportStream(
            {
                resume: resumeText,
                selfDescription: selfDescription || "Not provided",
                jobDescription,
            },
            (_chunk, totalLength) => {
                if (!aborted) send("delta", { received: totalLength });
            }
        );

        if (aborted) return res.end();

        send("stage", { message: "Saving your strategy..." });
        const interviewReport = await interviewReportModel.create({
            user: req.user.id,
            resume: resumeText,
            selfDescription: selfDescription || "Not provided",
            jobDescription,
            ...report,
        });

        send("done", { interviewReport });
        res.end();
    } catch (error) {
        console.error("SSE report generation failed:", error);
        // Headers are already sent, so report the failure in-band rather than
        // handing off to the central error middleware.
        send("error", { message: "Could not generate your report. Please try again." });
        res.end();
    }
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

/**
 * @description Queue an ATS resume PDF build. Returns a jobId to poll.
 * Falls back to a direct inline compile when no Redis/queue is configured.
 */
const queueResumePdfController = asyncHandler(async (req, res) => {
    const { interviewReportId } = req.params;

    const interviewReport = await interviewReportModel.findOne({
        _id: interviewReportId,
        user: req.user.id,
    });
    if (!interviewReport) {
        throw new ApiError(404, "Interview report not found.");
    }

    const { resume, jobDescription, selfDescription } = interviewReport;

    // No queue available → tell the client to use the direct download route.
    if (!isQueueEnabled()) {
        return res.status(200).json({ mode: "inline", message: "Queue disabled; download directly." });
    }

    // userId is stored on the job so the polling route can verify ownership.
    const { jobId } = await enqueueResumePdf({
        resume,
        jobDescription,
        selfDescription,
        userId: String(req.user.id),
    });
    res.status(202).json({ mode: "queued", jobId, message: "Resume build queued." });
});

/**
 * @description Poll a queued resume build. Streams the PDF back once complete.
 */
const getResumePdfJobController = asyncHandler(async (req, res) => {
    const { jobId } = req.params;

    if (!isQueueEnabled()) {
        throw new ApiError(400, "Queue is not enabled on this server.");
    }

    const job = await getResumePdfJob(jobId);
    // Ownership check: a job belonging to another user must be indistinguishable
    // from one that doesn't exist, so PDFs can't be harvested by guessing job ids.
    if (!job || job.userId !== String(req.user.id)) {
        throw new ApiError(404, "Job not found or expired.");
    }

    if (job.state === "failed") {
        throw new ApiError(500, job.failedReason || "Resume build failed.");
    }

    if (job.state !== "completed") {
        return res.status(200).json({ state: job.state, progress: job.progress });
    }

    const pdfBuffer = Buffer.from(job.result.pdfBase64, "base64");
    res.set({
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename=resume_${jobId}.pdf`,
    });
    res.send(pdfBuffer);
});

module.exports = {
    generateInterViewReportController,
    streamInterviewReportController,
    getInterviewReportByIdController,
    getAllInterviewReportsController,
    generateResumePdfController,
    queueResumePdfController,
    getResumePdfJobController
};
