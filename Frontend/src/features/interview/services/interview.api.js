import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL
        ? `${import.meta.env.VITE_API_URL}/api/interview`
        : "http://localhost:3000/api/interview",
    withCredentials: true,
});



const generateInterviewReport = async (resumeFile, selfDescription, jobDescription) => {
    let file = resumeFile;
    let selfDesc = selfDescription;
    let jobDesc = jobDescription;

    if (resumeFile && typeof resumeFile === 'object' && !(resumeFile instanceof File)) {
        file = resumeFile.resumeFile;
        selfDesc = resumeFile.selfDescription;
        jobDesc = resumeFile.jobDescription;
    }

    const formData = new FormData();
    formData.append("resume", file);
    formData.append("selfDescription", selfDesc || "");
    formData.append("jobDescription", jobDesc || "");

    const response = await api.post("/", formData, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });

    return response.data;
}

// Base origin without the /api/interview suffix, for raw fetch calls.
const API_ORIGIN = import.meta.env.VITE_API_URL || "http://localhost:3000";

/**
 * Streaming report generation over Server-Sent Events.
 *
 * EventSource can't send a multipart POST body, so we POST with fetch and read
 * the SSE-formatted response with a ReadableStream reader.
 *
 * @param {object} params
 * @param {(stage: string) => void} params.onStage
 * @param {(bytes: number) => void} params.onDelta
 * @returns {Promise<object>} the saved interview report
 */
const generateInterviewReportStream = async ({ resumeFile, selfDescription, jobDescription, onStage, onDelta }) => {
    const formData = new FormData();
    if (resumeFile) formData.append("resume", resumeFile);
    formData.append("selfDescription", selfDescription || "");
    formData.append("jobDescription", jobDescription || "");

    const response = await fetch(`${API_ORIGIN}/api/interview/stream`, {
        method: "POST",
        body: formData,
        credentials: "include",
    });

    if (!response.ok || !response.body) {
        const text = await response.text().catch(() => "");
        throw new Error(text || `Request failed with status ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let report = null;
    let streamError = null;

    // SSE frames are separated by a blank line; parse them out of the buffer.
    for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split("\n\n");
        buffer = frames.pop() || ""; // keep the trailing partial frame

        for (const frame of frames) {
            if (!frame.trim()) continue;
            let event = "message";
            let data = "";
            for (const line of frame.split("\n")) {
                if (line.startsWith("event:")) event = line.slice(6).trim();
                else if (line.startsWith("data:")) data += line.slice(5).trim();
            }
            if (!data) continue;

            let payload;
            try {
                payload = JSON.parse(data);
            } catch {
                continue;
            }

            if (event === "stage") onStage?.(payload.message);
            else if (event === "delta") onDelta?.(payload.received);
            else if (event === "done") report = payload.interviewReport;
            else if (event === "error") streamError = payload.message;
        }
    }

    if (streamError) throw new Error(streamError);
    if (!report) throw new Error("The server did not return a report.");
    return report;
};

const queueResumePdf = async (interviewReportId) => {
    const res = await api.post(`/resume/pdf/${interviewReportId}`);
    return res.data; // { mode: 'queued', jobId } | { mode: 'inline' }
};

const pollResumePdfJob = async (jobId) => {
    const res = await api.get(`/resume/job/${jobId}`, { responseType: "blob" });
    // A JSON body means the job is still running; a PDF blob means it's done.
    if (res.data.type === "application/pdf") {
        return { done: true, blob: res.data };
    }
    const text = await res.data.text();
    return { done: false, ...JSON.parse(text) };
};

const getInterviewReportById = async (interviewId) => {
    const response = await api.get(`/${interviewId}`);
    return response.data;
}

const getAllInterviewReports = async () => {
    const response = await api.get("/");
    return response.data;
}

const getResumePdfApi = async (interviewReportId) => {
    const response = await api.get(`/resume/pdf/${interviewReportId}`, {
        responseType: "blob"
    });
    return response.data;
}

export {
    generateInterviewReport,
    generateInterviewReportStream,
    getInterviewReportById,
    getAllInterviewReports,
    getResumePdfApi,
    queueResumePdf,
    pollResumePdfJob,
};
