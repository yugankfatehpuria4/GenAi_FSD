const { GoogleGenAI } = require("@google/genai");
const { z } = require("zod");
const config = require("../config/env");

const ai = new GoogleGenAI({ apiKey: config.googleGenAiApiKey });

const MODEL = "gemini-2.5-flash";

// ── Question generation ───────────────────────────────────────────────────────
const questionsSchema = z.object({
    questions: z.array(z.object({
        question: z.string().describe("A concise, spoken-interview-style question the interviewer asks out loud"),
        category: z.enum(["technical", "behavioral"]).describe("Whether this is a technical or behavioral question"),
        idealPoints: z.array(z.string()).describe("3-5 key points a strong answer should cover"),
    })).describe("Ordered list of interview questions"),
});

async function generateMockQuestions({ role, jobDescription, resume, count = 5 }) {
    const prompt = `You are a senior technical interviewer conducting a LIVE spoken mock interview.
Generate exactly ${count} interview questions for the following role.

Role: ${role}
${jobDescription ? `Job Description:\n${jobDescription}\n` : ""}
${resume && resume !== "Not provided" ? `Candidate background:\n${resume}\n` : ""}

Rules:
- Mix technical and behavioral questions (roughly 60% technical, 40% behavioral).
- Questions must sound natural when spoken aloud — short, clear, one idea each.
- Start with an easy warm-up question, then increase difficulty.
- Tailor difficulty and topics to the role and job description.
- For each question, list 3-5 "idealPoints" a strong answer should cover.`;

    const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: questionsSchema.toJSONSchema(),
        },
    });

    const parsed = JSON.parse(response.text);
    return parsed.questions;
}

// ── Per-answer scoring ────────────────────────────────────────────────────────
const scoreSchema = z.object({
    score: z.number().describe("Score from 0 to 100 for how well the candidate answered"),
    strengths: z.array(z.string()).describe("1-3 specific things the candidate did well"),
    improvements: z.array(z.string()).describe("1-3 specific, actionable ways to improve the answer"),
    followUp: z.string().describe("A natural follow-up question an interviewer might ask next, or empty string if none"),
    modelAnswer: z.string().describe("A concise example of a strong answer (2-4 sentences)"),
});

async function scoreMockAnswer({ role, question, category, idealPoints, transcript }) {
    const prompt = `You are an expert interviewer scoring a candidate's spoken answer in a mock interview for the role of "${role}".

Question (${category}): ${question}
Key points a strong answer should cover: ${(idealPoints || []).join("; ") || "N/A"}

Candidate's spoken answer (auto-transcribed, may contain minor transcription errors — do NOT penalize grammar/filler that comes from speech-to-text):
"""
${transcript || "(no answer given)"}
"""

Score the ANSWER'S SUBSTANCE, structure, and relevance. Be fair but honest and specific.
- If the answer is empty or off-topic, give a low score and explain what was missing.
- Reward concrete examples, correct reasoning, and clear structure (e.g. STAR for behavioral).
- Keep feedback concrete and actionable, referencing what the candidate actually said.`;

    const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: scoreSchema.toJSONSchema(),
        },
    });

    return JSON.parse(response.text);
}

// ── Final session summary ─────────────────────────────────────────────────────
const summarySchema = z.object({
    overallScore: z.number().describe("Overall interview score from 0 to 100"),
    summary: z.string().describe("A 2-3 sentence overall assessment of the candidate's performance"),
    keyStrengths: z.array(z.string()).describe("2-4 overall strengths across the interview"),
    keyImprovements: z.array(z.string()).describe("2-4 top priorities to improve before a real interview"),
});

async function generateMockSummary({ role, answers }) {
    const answersText = answers.map((a, i) =>
        `Q${i + 1} (score ${a.score ?? "N/A"}): ${a.transcript || "(no answer)"}`
    ).join("\n\n");

    const prompt = `You are an interview coach summarizing a candidate's mock interview for the role of "${role}".

Here are their answers and per-question scores:
${answersText}

Provide an honest overall assessment, an overall score (0-100), their main strengths, and the most important areas to improve before the real interview.`;

    const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: summarySchema.toJSONSchema(),
        },
    });

    return JSON.parse(response.text);
}

module.exports = { generateMockQuestions, scoreMockAnswer, generateMockSummary };
