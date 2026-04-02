import { useRef, useState, useCallback, useEffect } from "react";
import type { Socket } from "socket.io-client";
import type { VoiceSTTReturn } from "./sttTypes";

/**
 * Native-style STT for Electron: Chromium Web Speech API (`SpeechRecognition`).
 * Uses the OS/browser speech stack (on macOS, integrated with system dictation where available).
 * No server relay and no OpenAI Realtime STT.
 */
export function useWebSpeechSTT(
  onFinalTranscript?: (text: string) => void,
  onBargeIn?: () => void,
  socketRef?: { current: Socket | null },
): VoiceSTTReturn {
  void socketRef;

  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [isMuted, setIsMuted] = useState(false);
  const isMutedRef = useRef(false);
  const listeningRef = useRef(false);

  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<WebSpeechRecognition | null>(null);

  const onFinalRef = useRef(onFinalTranscript);
  const onBargeInRef = useRef(onBargeIn);
  useEffect(() => {
    onFinalRef.current = onFinalTranscript;
    onBargeInRef.current = onBargeIn;
  }, [onFinalTranscript, onBargeIn]);

  const SR =
    typeof window !== "undefined"
      ? (
          window as unknown as {
            webkitSpeechRecognition?: new () => WebSpeechRecognition;
            SpeechRecognition?: new () => WebSpeechRecognition;
          }
        ).webkitSpeechRecognition ||
        (
          window as unknown as {
            SpeechRecognition?: new () => WebSpeechRecognition;
          }
        ).SpeechRecognition
      : undefined;

  const isSupported =
    typeof navigator !== "undefined" &&
    !!navigator.mediaDevices?.getUserMedia &&
    !!SR;

  const toggleMute = useCallback(() => {
    const next = !isMutedRef.current;
    isMutedRef.current = next;
    setIsMuted(next);
    if (next) {
      setInterimTranscript("");
    }
  }, []);

  const stopRecognitionOnly = useCallback(() => {
    const r = recognitionRef.current;
    recognitionRef.current = null;
    if (r) {
      try {
        r.onend = null;
        r.stop();
      } catch {
        try {
          r.abort();
        } catch {
          /* ignore */
        }
      }
    }
  }, []);

  const startListening = useCallback(async () => {
    if (!isSupported || !SR) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });
      streamRef.current = stream;

      const ctx = new AudioContext();
      audioContextRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      sourceRef.current = source;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.78;
      source.connect(analyser);
      analyserRef.current = analyser;

      const lang =
        import.meta.env.VITE_STT_LANGUAGE?.trim() || "en-US";
      const recognition = new SR();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = lang;

      recognition.onresult = (event: WebSpeechRecognitionEvent) => {
        if (isMutedRef.current) return;
        let interim = "";
        let finals = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const res = event.results[i];
          const piece = res[0]?.transcript ?? "";
          if (res.isFinal) finals += piece;
          else {
            interim += piece;
            if (piece.trim()) onBargeInRef.current?.();
          }
        }
        if (finals.trim()) {
          setInterimTranscript("");
          onFinalRef.current?.(finals.trim());
        } else if (interim) {
          setInterimTranscript(interim.trim());
        }
      };

      recognition.onerror = (ev: WebSpeechRecognitionErrorEvent) => {
        console.error("[WebSpeech STT]", ev.error);
        if (ev.error === "not-allowed") {
          listeningRef.current = false;
          setIsListening(false);
        }
      };

      recognition.onend = () => {
        if (!listeningRef.current) return;
        try {
          recognition.start();
        } catch {
          /* already running */
        }
      };

      recognitionRef.current = recognition;
      listeningRef.current = true;
      recognition.start();
      setIsListening(true);
      console.log("[WebSpeech STT] Started", { lang });
    } catch (err) {
      console.error("[WebSpeech STT] Failed to start:", err);
    }
  }, [isSupported, SR]);

  const stopListening = useCallback(() => {
    listeningRef.current = false;
    stopRecognitionOnly();

    analyserRef.current = null;
    sourceRef.current?.disconnect();
    sourceRef.current = null;

    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      audioContextRef.current.close().catch(() => {});
    }
    audioContextRef.current = null;

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }

    setIsListening(false);
    setInterimTranscript("");
    console.log("[WebSpeech STT] Stopped");
  }, [stopRecognitionOnly]);

  useEffect(() => {
    return () => {
      listeningRef.current = false;
      stopRecognitionOnly();
      sourceRef.current?.disconnect();
      if (
        audioContextRef.current &&
        audioContextRef.current.state !== "closed"
      ) {
        audioContextRef.current.close().catch(() => {});
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [stopRecognitionOnly]);

  return {
    isListening,
    interimTranscript,
    startListening,
    stopListening,
    isSupported,
    isMuted,
    toggleMute,
    analyserRef,
    sttProviderId: "native-web-speech",
  };
}

/* Minimal DOM types (not in all TS lib configs) */
interface WebSpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((ev: WebSpeechRecognitionEvent) => void) | null;
  onerror: ((ev: WebSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
}

interface WebSpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [i: number]: { isFinal: boolean; 0: { transcript: string } };
  };
}

interface WebSpeechRecognitionErrorEvent {
  error: string;
}
