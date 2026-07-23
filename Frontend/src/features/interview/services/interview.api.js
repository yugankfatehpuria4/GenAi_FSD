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

export { generateInterviewReport, getInterviewReportById, getAllInterviewReports, getResumePdfApi };
