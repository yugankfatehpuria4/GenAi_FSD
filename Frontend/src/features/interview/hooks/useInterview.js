import {
    getAllInterviewReports,
    generateInterviewReport,
    generateInterviewReportStream,
    getInterviewReportById,
    getResumePdfApi,
    queueResumePdf,
    pollResumePdfJob,
} from "../services/interview.api";
import { useContext, useEffect, useState } from "react";
import { InterviewContext } from "../interview.context";
import { useParams } from "react-router";


export const useInterview = () => {
    const context = useContext(InterviewContext);
    const interviewId = useParams();
    if (!context) {
        throw new Error("useInterview must be used within an InterviewProvider");
    }
    const { loading, setloading, report, setreport, reports, setreports } = context;

    // Real progress reported by the SSE stream, surfaced to the loading screen.
    const [progress, setProgress] = useState({ stage: "", bytes: 0 });

    const generateReport = async (resumeFile, selfDescription, jobDescription) => {
        setloading(true);
        try {
            const response = await generateInterviewReport(resumeFile, selfDescription, jobDescription);
            setreport(response.interviewReport);
            return response.interviewReport;
        } catch (error) {
            console.error("Error generating interview report:", error);
            return null;
        } finally {
            setloading(false);
        }
    }

    /**
     * Streaming generation: shows real backend stages, and falls back to the
     * classic request/response endpoint if streaming fails for any reason.
     */
    const generateReportStreaming = async ({ resumeFile, selfDescription, jobDescription }) => {
        setloading(true);
        setProgress({ stage: "Uploading your details...", bytes: 0 });
        try {
            const result = await generateInterviewReportStream({
                resumeFile,
                selfDescription,
                jobDescription,
                onStage: (stage) => setProgress((p) => ({ ...p, stage })),
                onDelta: (bytes) => setProgress((p) => ({ ...p, bytes })),
            });
            setreport(result);
            return result;
        } catch (error) {
            console.error("Streaming failed, falling back to standard request:", error);
            setProgress({ stage: "Finishing up...", bytes: 0 });
            try {
                const response = await generateInterviewReport({ resumeFile, selfDescription, jobDescription });
                setreport(response.interviewReport);
                return response.interviewReport;
            } catch (fallbackError) {
                console.error("Error generating interview report:", fallbackError);
                return null;
            }
        } finally {
            setloading(false);
        }
    }

    const getReportById = async (id) => {
        const actualId = typeof id === 'object' ? id.interviewId : id;
        if (!actualId) return null;
        setloading(true);
        try {
            const response = await getInterviewReportById(actualId);
            setreport(response.interviewReport);
            return response.interviewReport;
        } catch (error) {
            console.error("Error fetching interview report by ID:", error);
            return null;
        } finally {
            setloading(false);
        }
    }

    const getReports = async () => {
        setloading(true);
        try {
            const response = await getAllInterviewReports();
            setreports(response.interviewReports);
            return response.interviewReports;
        } catch (error) {
            console.error("Error fetching all interview reports:", error);
            return null;
        } finally {
            setloading(false);
        }
    }

    const triggerDownload = (blob, filename) => {
        const url = window.URL.createObjectURL(new Blob([blob], { type: "application/pdf" }));
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", filename);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
    }

    /**
     * Downloads the ATS resume. Prefers the queued (non-blocking) build; if the
     * server has no queue configured it falls back to the direct compile route.
     */
    const getResumePdf = async (id) => {
        const actualId = typeof id === 'object' ? id.interviewId : id;
        if (!actualId) return;
        setloading(true);
        setProgress({ stage: "Building your ATS resume...", bytes: 0 });
        try {
            const queued = await queueResumePdf(actualId);

            if (queued.mode === "queued") {
                // Poll the worker until the PDF is ready (max ~90s).
                for (let attempt = 0; attempt < 45; attempt++) {
                    await new Promise((r) => setTimeout(r, 2000));
                    const status = await pollResumePdfJob(queued.jobId);
                    if (status.done) {
                        triggerDownload(status.blob, `resume_${actualId}.pdf`);
                        return;
                    }
                    setProgress({ stage: `Compiling your resume (${status.state})...`, bytes: 0 });
                }
                throw new Error("Resume build timed out.");
            }

            // Inline mode: compile and stream back in one request.
            const blob = await getResumePdfApi(actualId);
            triggerDownload(blob, `resume_${actualId}.pdf`);
        } catch (error) {
            console.error("Error downloading resume PDF:", error);
        } finally {
            setloading(false);
        }
    }

    useEffect(() => {
        if (interviewId && interviewId.interviewId) {
            getReportById(interviewId.interviewId);
        } else {
            getReports();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [interviewId]);

    return { loading, progress, report, reports, generateReport, generateReportStreaming, getReportById, getReports, getResumePdf };
}    