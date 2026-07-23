import { useState, useRef, useEffect, useCallback } from "react";

// Wraps the browser Web Speech API:
//  - Speech-to-text via SpeechRecognition (webkit-prefixed in Chrome/Edge)
//  - Text-to-speech via speechSynthesis (the interviewer's voice)
//
// Returns support flags, live transcript, and control functions.
export function useSpeech({ onTranscript } = {}) {
    const SpeechRecognition =
        typeof window !== "undefined" &&
        (window.SpeechRecognition || window.webkitSpeechRecognition);

    const speechSupported = Boolean(SpeechRecognition);
    const ttsSupported =
        typeof window !== "undefined" && "speechSynthesis" in window;

    const [listening, setListening] = useState(false);
    const [speaking, setSpeaking] = useState(false);
    const [interimTranscript, setInterimTranscript] = useState("");
    const [finalTranscript, setFinalTranscript] = useState("");
    const [error, setError] = useState(null);

    const recognitionRef = useRef(null);
    const finalRef = useRef(""); // accumulates finalized chunks across result events
    // Keep the latest callback in a ref so the recognition instance (built once)
    // always calls the current handler without needing to rebuild.
    const onTranscriptRef = useRef(onTranscript);
    useEffect(() => {
        onTranscriptRef.current = onTranscript;
    }, [onTranscript]);

    // Build the recognition instance once.
    useEffect(() => {
        if (!speechSupported) return;
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = "en-US";

        recognition.onresult = (event) => {
            let interim = "";
            for (let i = event.resultIndex; i < event.results.length; i++) {
                const chunk = event.results[i][0].transcript;
                if (event.results[i].isFinal) {
                    finalRef.current += chunk + " ";
                } else {
                    interim += chunk;
                }
            }
            const final = finalRef.current.trim();
            setFinalTranscript(final);
            setInterimTranscript(interim);
            // Push the combined transcript out via callback (an event handler, not an
            // effect) so consumers can update their own state without cascading renders.
            if (onTranscriptRef.current) {
                onTranscriptRef.current(`${final} ${interim}`.trim());
            }
        };

        recognition.onerror = (event) => {
            if (event.error === "no-speech" || event.error === "aborted") return;
            setError(event.error);
            setListening(false);
        };

        recognition.onend = () => {
            setListening(false);
            setInterimTranscript("");
        };

        recognitionRef.current = recognition;
        return () => {
            try {
                recognition.abort();
            } catch {
                /* noop */
            }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [speechSupported]);

    const startListening = useCallback(() => {
        if (!recognitionRef.current) return;
        setError(null);
        finalRef.current = "";
        setFinalTranscript("");
        setInterimTranscript("");
        try {
            recognitionRef.current.start();
            setListening(true);
        } catch {
            // start() throws if called while already started — safe to ignore.
        }
    }, []);

    const stopListening = useCallback(() => {
        if (!recognitionRef.current) return;
        try {
            recognitionRef.current.stop();
        } catch {
            /* noop */
        }
        setListening(false);
    }, []);

    const resetTranscript = useCallback(() => {
        finalRef.current = "";
        setFinalTranscript("");
        setInterimTranscript("");
    }, []);

    // Speak text and resolve when finished (or immediately if TTS unsupported).
    const speak = useCallback(
        (text) =>
            new Promise((resolve) => {
                if (!ttsSupported || !text) {
                    resolve();
                    return;
                }
                window.speechSynthesis.cancel();
                const utterance = new SpeechSynthesisUtterance(text);
                utterance.lang = "en-US";
                utterance.rate = 1;
                utterance.pitch = 1;
                // Prefer a natural-sounding English voice if available.
                const voices = window.speechSynthesis.getVoices();
                const preferred = voices.find((v) =>
                    /Google US English|Samantha|Microsoft Aria|Microsoft Jenny/i.test(v.name)
                );
                if (preferred) utterance.voice = preferred;

                utterance.onstart = () => setSpeaking(true);
                utterance.onend = () => {
                    setSpeaking(false);
                    resolve();
                };
                utterance.onerror = () => {
                    setSpeaking(false);
                    resolve();
                };
                window.speechSynthesis.speak(utterance);
            }),
        [ttsSupported]
    );

    const cancelSpeech = useCallback(() => {
        if (ttsSupported) window.speechSynthesis.cancel();
        setSpeaking(false);
    }, [ttsSupported]);

    // Clean up any in-flight speech on unmount.
    useEffect(() => {
        return () => {
            if (ttsSupported) window.speechSynthesis.cancel();
        };
    }, [ttsSupported]);

    return {
        speechSupported,
        ttsSupported,
        listening,
        speaking,
        interimTranscript,
        finalTranscript,
        error,
        startListening,
        stopListening,
        resetTranscript,
        speak,
        cancelSpeech,
    };
}
