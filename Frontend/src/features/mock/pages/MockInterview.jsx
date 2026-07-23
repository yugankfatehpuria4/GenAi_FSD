import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams, Link } from "react-router";
import "../style/mock.scss";
import { useSpeech } from "../hooks/useSpeech";
import {
    startMockSession,
    submitMockAnswer,
    finishMockSession,
    getMockSession,
} from "../services/mock.api";

const ScoreRing = ({ value = 0, size = 72 }) => {
    const r = (size - 8) / 2;
    const c = 2 * Math.PI * r;
    const offset = c - (Math.max(0, Math.min(100, value)) / 100) * c;
    const tone = value >= 75 ? "high" : value >= 50 ? "mid" : "low";
    return (
        <div className={`score-ring score-ring--${tone}`} style={{ width: size, height: size }}>
            <svg width={size} height={size}>
                <circle cx={size / 2} cy={size / 2} r={r} className="score-ring__track" strokeWidth="6" fill="none" />
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={r}
                    className="score-ring__value"
                    strokeWidth="6"
                    fill="none"
                    strokeDasharray={c}
                    strokeDashoffset={offset}
                    strokeLinecap="round"
                    transform={`rotate(-90 ${size / 2} ${size / 2})`}
                />
            </svg>
            <span className="score-ring__label">{Math.round(value)}</span>
        </div>
    );
};

const MicIcon = () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
        <path d="M19 10v2a7 7 0 0 1-14 0v-2" /><line x1="12" y1="19" x2="12" y2="23" /><line x1="8" y1="23" x2="16" y2="23" />
    </svg>
);

const MockInterview = () => {
    const navigate = useNavigate();
    const { sessionId: routeSessionId } = useParams();
    // Live transcript flows straight into the editable answer box via this callback.
    const speech = useSpeech({ onTranscript: (text) => setEditedAnswer(text) });

    const [stage, setStage] = useState("setup"); // setup | interview | summary
    const [role, setRole] = useState("");
    const [jobDescription, setJobDescription] = useState("");
    const [session, setSession] = useState(null);
    const [index, setIndex] = useState(0);
    const [feedbacks, setFeedbacks] = useState({}); // questionIndex -> feedback
    const [busy, setBusy] = useState(false);
    const [busyLabel, setBusyLabel] = useState("");
    const [errorMsg, setErrorMsg] = useState("");
    const [editedAnswer, setEditedAnswer] = useState("");

    const spokenForIndex = useRef(-1);

    // Load an existing session when visiting /mock/:sessionId (review mode).
    useEffect(() => {
        if (!routeSessionId) return;
        (async () => {
            setBusy(true);
            setBusyLabel("Loading session...");
            try {
                const s = await getMockSession(routeSessionId);
                setSession(s);
                const fb = {};
                (s.answers || []).forEach((a) => { fb[a.questionIndex] = a; });
                setFeedbacks(fb);
                setStage(s.status === "completed" ? "summary" : "interview");
            } catch {
                setErrorMsg("Could not load that mock session.");
            } finally {
                setBusy(false);
            }
        })();
    }, [routeSessionId]);

    const currentQuestion = session?.questions?.[index];
    const currentFeedback = feedbacks[index];

    // Interviewer reads each new question aloud once.
    useEffect(() => {
        if (stage !== "interview" || !currentQuestion) return;
        if (spokenForIndex.current === index) return;
        spokenForIndex.current = index;
        speech.resetTranscript();
        setEditedAnswer("");
        speech.speak(`Question ${index + 1}. ${currentQuestion.question}`);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [stage, index, currentQuestion]);

    const handleStart = async () => {
        if (!role.trim()) {
            setErrorMsg("Please enter the role you're interviewing for.");
            return;
        }
        setErrorMsg("");
        setBusy(true);
        setBusyLabel("Preparing your interviewer...");
        try {
            const s = await startMockSession({ role: role.trim(), jobDescription });
            setSession(s);
            setIndex(0);
            setFeedbacks({});
            spokenForIndex.current = -1;
            setStage("interview");
            navigate(`/mock/${s._id}`, { replace: true });
        } catch (e) {
            setErrorMsg(e?.response?.data?.message || "Could not start the interview. Try again.");
        } finally {
            setBusy(false);
        }
    };

    const toggleMic = () => {
        if (speech.speaking) speech.cancelSpeech();
        if (speech.listening) speech.stopListening();
        else speech.startListening();
    };

    const handleSubmitAnswer = async () => {
        const answer = editedAnswer.trim();
        if (speech.listening) speech.stopListening();
        if (!answer) {
            setErrorMsg("Give an answer first — use the mic or type one in.");
            return;
        }
        setErrorMsg("");
        setBusy(true);
        setBusyLabel("Scoring your answer...");
        try {
            const feedback = await submitMockAnswer(session._id, index, answer);
            setFeedbacks((prev) => ({ ...prev, [index]: feedback }));
        } catch (e) {
            setErrorMsg(e?.response?.data?.message || "Could not score that answer.");
        } finally {
            setBusy(false);
        }
    };

    const goNext = () => {
        speech.cancelSpeech();
        if (index < session.questions.length - 1) {
            setIndex((i) => i + 1);
        }
    };

    const handleFinish = async () => {
        speech.cancelSpeech();
        setBusy(true);
        setBusyLabel("Compiling your performance report...");
        try {
            const s = await finishMockSession(session._id);
            setSession(s);
            setStage("summary");
        } catch (e) {
            setErrorMsg(e?.response?.data?.message || "Could not finish the interview.");
        } finally {
            setBusy(false);
        }
    };

    const answeredCount = Object.keys(feedbacks).length;
    const isLast = session && index === session.questions.length - 1;

    // ── Busy overlay ──────────────────────────────────────────────────────────
    if (busy) {
        return (
            <main className="mock-loading">
                <div className="mock-loading__orb" />
                <p>{busyLabel || "Working..."}</p>
            </main>
        );
    }

    // ── Setup stage ───────────────────────────────────────────────────────────
    if (stage === "setup") {
        return (
            <div className="mock-page">
                <TopBar />
                <div className="mock-setup">
                    <span className="mock-eyebrow">Live AI Mock Interview</span>
                    <h1>Practice out loud. <span className="grad">Get scored instantly.</span></h1>
                    <p className="mock-setup__lead">
                        Your AI interviewer asks questions aloud, listens to your spoken answers,
                        and grades each one in real time — just like the real thing.
                    </p>

                    {!speech.speechSupported && (
                        <div className="mock-warn">
                            Your browser doesn't support voice input. Chrome or Edge on desktop works best —
                            you can still type your answers here.
                        </div>
                    )}

                    <div className="mock-setup__card">
                        <label className="mock-field">
                            <span>Target Role <em>*</em></span>
                            <input
                                value={role}
                                onChange={(e) => setRole(e.target.value)}
                                placeholder="e.g. Frontend Engineer, Data Analyst, SDE-1"
                            />
                        </label>
                        <label className="mock-field">
                            <span>Job Description <em className="optional">(optional — tailors the questions)</em></span>
                            <textarea
                                value={jobDescription}
                                onChange={(e) => setJobDescription(e.target.value)}
                                rows={5}
                                placeholder="Paste the job description to get role-specific questions..."
                            />
                        </label>
                        {errorMsg && <p className="mock-error">{errorMsg}</p>}
                        <button className="mock-btn mock-btn--primary" onClick={handleStart}>
                            <MicIcon /> Start Mock Interview
                        </button>
                    </div>

                    <ul className="mock-tips">
                        <li>🎙️ Speak naturally — answers are transcribed live.</li>
                        <li>⚡ Each answer is scored with strengths & fixes.</li>
                        <li>📊 Get an overall report you can revisit anytime.</li>
                    </ul>
                </div>
            </div>
        );
    }

    // ── Summary stage ─────────────────────────────────────────────────────────
    if (stage === "summary" && session) {
        return (
            <div className="mock-page">
                <TopBar />
                <div className="mock-summary">
                    <div className="mock-summary__hero">
                        <ScoreRing value={session.overallScore || 0} size={120} />
                        <div>
                            <span className="mock-eyebrow">Interview Complete</span>
                            <h1>{session.role}</h1>
                            <p>{session.summary}</p>
                        </div>
                    </div>

                    <div className="mock-summary__cols">
                        <div className="mock-col mock-col--good">
                            <h3>💪 Key Strengths</h3>
                            <ul>{(session.keyStrengths || []).map((s, i) => <li key={i}>{s}</li>)}</ul>
                        </div>
                        <div className="mock-col mock-col--improve">
                            <h3>🎯 Focus Areas</h3>
                            <ul>{(session.keyImprovements || []).map((s, i) => <li key={i}>{s}</li>)}</ul>
                        </div>
                    </div>

                    <h2 className="mock-breakdown__title">Question Breakdown</h2>
                    <div className="mock-breakdown">
                        {session.questions.map((q, i) => {
                            const a = feedbacks[i];
                            return (
                                <div className="mock-review" key={i}>
                                    <div className="mock-review__head">
                                        <span className={`chip chip--${q.category}`}>{q.category}</span>
                                        <p>{q.question}</p>
                                        {a ? <ScoreRing value={a.score || 0} size={54} /> : <span className="chip chip--skip">Skipped</span>}
                                    </div>
                                    {a && (
                                        <div className="mock-review__body">
                                            <p className="mock-review__ans"><strong>You said:</strong> {a.transcript || "—"}</p>
                                            {a.improvements?.length > 0 && (
                                                <p className="mock-review__fix"><strong>Improve:</strong> {a.improvements.join(" ")}</p>
                                            )}
                                            {a.modelAnswer && (
                                                <p className="mock-review__model"><strong>Model answer:</strong> {a.modelAnswer}</p>
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    <div className="mock-summary__actions">
                        <Link to="/dashboard" className="mock-btn mock-btn--ghost">← Back to Dashboard</Link>
                        <button className="mock-btn mock-btn--primary" onClick={() => { setStage("setup"); setSession(null); navigate("/mock", { replace: true }); }}>
                            Start Another
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // ── Interview stage ───────────────────────────────────────────────────────
    return (
        <div className="mock-page">
            <TopBar />
            <div className="mock-run">
                <div className="mock-run__progress">
                    <span>Question {index + 1} of {session.questions.length}</span>
                    <div className="mock-run__bar">
                        <div style={{ width: `${((index + 1) / session.questions.length) * 100}%` }} />
                    </div>
                    <span>{answeredCount} answered</span>
                </div>

                <div className="mock-stage">
                    <div className={`mock-avatar ${speech.speaking ? "is-speaking" : ""}`}>
                        <div className="mock-avatar__core">AI</div>
                        <div className="mock-avatar__wave" />
                    </div>
                    <span className={`chip chip--${currentQuestion.category}`}>{currentQuestion.category}</span>
                    <h2 className="mock-question">{currentQuestion.question}</h2>
                    <button className="mock-replay" onClick={() => speech.speak(currentQuestion.question)} disabled={speech.speaking}>
                        🔊 {speech.speaking ? "Speaking..." : "Replay question"}
                    </button>
                </div>

                {!currentFeedback ? (
                    <div className="mock-answer">
                        <div className="mock-answer__mic">
                            <button
                                className={`mic-btn ${speech.listening ? "is-live" : ""}`}
                                onClick={toggleMic}
                                disabled={!speech.speechSupported}
                                title={speech.speechSupported ? "Toggle microphone" : "Voice not supported — type below"}
                            >
                                <MicIcon />
                                {speech.listening && <span className="mic-btn__pulse" />}
                            </button>
                            <span className="mic-status">
                                {speech.listening ? "Listening — speak your answer" : "Tap to speak"}
                            </span>
                        </div>

                        <textarea
                            className="mock-answer__text"
                            value={editedAnswer}
                            onChange={(e) => setEditedAnswer(e.target.value)}
                            placeholder="Your spoken answer appears here. You can also type or edit it before submitting."
                            rows={5}
                        />
                        {errorMsg && <p className="mock-error">{errorMsg}</p>}
                        <div className="mock-answer__actions">
                            {index > 0 && <button className="mock-btn mock-btn--ghost" onClick={() => setIndex((i) => i - 1)}>← Previous</button>}
                            <button className="mock-btn mock-btn--primary" onClick={handleSubmitAnswer}>Submit Answer</button>
                        </div>
                    </div>
                ) : (
                    <div className="mock-feedback">
                        <div className="mock-feedback__head">
                            <ScoreRing value={currentFeedback.score || 0} size={72} />
                            <div>
                                <h3>Instant Feedback</h3>
                                <p className="mock-feedback__ans">You said: “{currentFeedback.transcript}”</p>
                            </div>
                        </div>
                        <div className="mock-feedback__grid">
                            {currentFeedback.strengths?.length > 0 && (
                                <div className="fb-block fb-block--good">
                                    <h4>What worked</h4>
                                    <ul>{currentFeedback.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul>
                                </div>
                            )}
                            {currentFeedback.improvements?.length > 0 && (
                                <div className="fb-block fb-block--improve">
                                    <h4>How to improve</h4>
                                    <ul>{currentFeedback.improvements.map((s, i) => <li key={i}>{s}</li>)}</ul>
                                </div>
                            )}
                        </div>
                        {currentFeedback.modelAnswer && (
                            <div className="fb-model">
                                <h4>💡 Model answer</h4>
                                <p>{currentFeedback.modelAnswer}</p>
                            </div>
                        )}
                        {currentFeedback.followUp && (
                            <p className="fb-followup"><strong>Likely follow-up:</strong> {currentFeedback.followUp}</p>
                        )}
                        <div className="mock-answer__actions">
                            <button className="mock-btn mock-btn--ghost" onClick={() => setFeedbacks((prev) => { const n = { ...prev }; delete n[index]; return n; })}>
                                Retry answer
                            </button>
                            {isLast ? (
                                <button className="mock-btn mock-btn--primary" onClick={handleFinish}>Finish & See Report →</button>
                            ) : (
                                <button className="mock-btn mock-btn--primary" onClick={goNext}>Next Question →</button>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

const TopBar = () => {
    const navigate = useNavigate();
    return (
        <nav className="mock-nav">
            <span className="mock-nav__logo" onClick={() => navigate("/")}>✦ InterviewMaster</span>
            <Link to="/dashboard" className="mock-nav__back">← Dashboard</Link>
        </nav>
    );
};

export default MockInterview;
