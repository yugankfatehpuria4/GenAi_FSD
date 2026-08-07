import axios from "axios";
import { API_ORIGIN } from "../../../lib/apiBase";

const api = axios.create({
    baseURL: `${API_ORIGIN}/api/mock`,
    withCredentials: true,
});

export const startMockSession = async ({ role, jobDescription, interviewReportId }) => {
    const res = await api.post("/start", { role, jobDescription, interviewReportId });
    return res.data.session;
};

export const submitMockAnswer = async (sessionId, questionIndex, transcript) => {
    const res = await api.post(`/${sessionId}/answer`, { questionIndex, transcript });
    return res.data.feedback;
};

export const finishMockSession = async (sessionId) => {
    const res = await api.post(`/${sessionId}/finish`);
    return res.data.session;
};

export const listMockSessions = async () => {
    const res = await api.get("/");
    return res.data.sessions;
};

export const getMockSession = async (sessionId) => {
    const res = await api.get(`/${sessionId}`);
    return res.data.session;
};
