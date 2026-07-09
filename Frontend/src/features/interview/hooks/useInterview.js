import { getAllInterviewReports,generateInterviewReport,getInterviewReportById, getResumePdfApi } from "../services/interview.api";
import { useContext,useEffect } from "react";
import { InterviewContext } from "../interview.context";
import { useParams } from "react-router";


export const useInterview = () => {
    const context = useContext(InterviewContext);
    const interviewId = useParams();
    if (!context) {
        throw new Error("useInterview must be used within an InterviewProvider");
    }
    const { loading, setloading, report, setreport, reports, setreports } = context;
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

    const getResumePdf = async (id) => {
        const actualId = typeof id === 'object' ? id.interviewId : id;
        if (!actualId) return;
        setloading(true);
        try {
            const blob = await getResumePdfApi(actualId);
            const url = window.URL.createObjectURL(new Blob([blob], { type: "application/pdf" }));
            const link = document.createElement("a");
            link.href = url;
            link.setAttribute("download", `resume_${actualId}.pdf`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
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

    return { loading, report, reports, generateReport, getReportById, getReports, getResumePdf };
}    