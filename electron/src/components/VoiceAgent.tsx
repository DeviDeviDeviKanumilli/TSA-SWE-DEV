import { useState, useCallback, useEffect, useRef } from "react";
import { useSocket } from "@/hooks/useSocket";
import { useWebSpeechSTT } from "@/hooks/useWebSpeechSTT";
import { useAudioPlayer } from "@/hooks/useAudioPlayer";
import { MicButton } from "./MicButton";
import { AudioWaveform } from "./AudioWaveform";
import type { TranscriptEntry } from "@/lib/types";

/** Personalize the centered greeting — wire from server/KB later if desired */
const DISPLAY_NAME = "Jordan";

export function VoiceAgent() {
  const [entries, setEntries] = useState<TranscriptEntry[]>([]);
  const [streamingText, setStreamingText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [hasInteracted, setHasInteracted] = useState(false);

  const streamingTextRef = useRef("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const messageCountRef = useRef(0);

  const {
    isConnected,
    sendMessage,
    stopAudio,
    onAssistantText,
    onAudioChunk,
    onAudioDone,
    onError,
    onConsoleLog,
    socketRef,
  } = useSocket();

  const { playChunk, stopPlayback, initAudio, isPlaying } = useAudioPlayer();

  // Stable refs for functions used in barge-in callback
  const stopAudioRef = useRef(stopAudio);
  const stopPlaybackRef = useRef(stopPlayback);
  const sendMessageRef = useRef(sendMessage);
  const isPlayingRef = useRef(isPlaying);
  useEffect(() => {
    stopAudioRef.current = stopAudio;
    stopPlaybackRef.current = stopPlayback;
    sendMessageRef.current = sendMessage;
    isPlayingRef.current = isPlaying;
  }, [stopAudio, stopPlayback, sendMessage, isPlaying]);

  // Instant barge-in: any speech detected → kill audio immediately
  const handleBargeIn = useCallback(() => {
    // Only act if audio is actually playing
    if (!isPlayingRef.current()) return;

    // Stop local audio playback instantly
    stopPlaybackRef.current();

    // Tell server to abort pipeline (stops LLM + TTS)
    stopAudioRef.current();

    // Finalize any in-progress streaming assistant text
    const pendingText = streamingTextRef.current;
    if (pendingText) {
      setEntries((prev) => [...prev, {
        id: crypto.randomUUID(),
        role: "assistant",
        text: pendingText,
        timestamp: Date.now(),
      }]);
      setStreamingText("");
      streamingTextRef.current = "";
    }
  }, []);

  // On final transcript — send the complete user message
  const handleFinalTranscript = useCallback((text: string) => {
    if (!text.trim()) return;
    messageCountRef.current++;
    console.log("[VoiceAgent] Final transcript (#" + messageCountRef.current + "):", text.trim());

    // First message is just the greeting trigger — send to server but hide from UI
    if (messageCountRef.current === 1) {
      sendMessageRef.current(text.trim());
      return;
    }

    setHasInteracted(true);

    const entry: TranscriptEntry = {
      id: crypto.randomUUID(),
      role: "user",
      text: text.trim(),
      timestamp: Date.now(),
    };
    setEntries((prev) => [...prev, entry]);

    sendMessageRef.current(text.trim());
  }, []);

  const {
    isListening,
    interimTranscript,
    startListening,
    stopListening,
    isMuted,
    toggleMute,
    analyserRef,
  } = useWebSpeechSTT(handleFinalTranscript, handleBargeIn, socketRef);

  // Wire up socket event handlers
  useEffect(() => {
    onAssistantText((text, done) => {
      console.log("[VoiceAgent] assistant_text:", { text: text.slice(0, 80), done });
      // Suppress UI for the first (greeting) exchange
      if (messageCountRef.current <= 1) {
        if (done) {
          streamingTextRef.current = "";
          setStreamingText("");
        }
        return;
      }
      if (done) {
        const finalText = streamingTextRef.current;
        if (finalText) {
          const entry: TranscriptEntry = {
            id: crypto.randomUUID(),
            role: "assistant",
            text: finalText,
            timestamp: Date.now(),
          };
          setEntries((prev) => [...prev, entry]);
          setStreamingText("");
          streamingTextRef.current = "";
        }
      } else {
        streamingTextRef.current += text;
        setStreamingText(streamingTextRef.current);
      }
    });

    onAudioChunk((data) => {
      console.log("[VoiceAgent] audio_chunk received, length:", data.length);
      playChunk(data);
    });

    onAudioDone(() => {
      console.log("[VoiceAgent] audio_done");
    });

    onError((message) => {
      console.error("[VoiceAgent] error:", message);
      setError(message);
      setTimeout(() => setError(null), 5000);
    });

    onConsoleLog((message) => {
      console.log("[VoiceAgent] console_log:", message);
      // Suppress UI for the first (greeting) exchange
      if (messageCountRef.current <= 1) return;
      setEntries((prev) => [...prev, {
        id: crypto.randomUUID(),
        role: "console",
        text: message,
        timestamp: Date.now(),
      }]);
    });
  }, [onAssistantText, onAudioChunk, onAudioDone, onError, onConsoleLog, playChunk]);

  // Mark as interacted as soon as user starts speaking (skip first greeting message)
  useEffect(() => {
    if (interimTranscript && !hasInteracted && messageCountRef.current >= 1) {
      setHasInteracted(true);
    }
  }, [interimTranscript, hasInteracted]);

  // Auto-scroll chat log to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [entries, streamingText]);

  // Initialize audio context when connected (STT starts closed — user clicks mic to begin)
  const prevConnectedRef = useRef(false);
  useEffect(() => {
    if (isConnected && !prevConnectedRef.current) {
      console.log("[VoiceAgent] Connected — initializing audio (STT off until mic click)");
      initAudio();
    }
    prevConnectedRef.current = isConnected;
  }, [isConnected, initAudio]);

  const handleMicClick = useCallback(() => {
    initAudio();
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening, initAudio]);

  const centerMain =
    (interimTranscript && hasInteracted) ||
    (entries.length === 0 && !streamingText && !hasInteracted);

  const statusColor = isListening ? "#34d399" : isConnected ? "#9ca3af" : "#f87171";

  return (
    <div className="flex h-full min-h-0 w-full flex-col bg-transparent">
      {/* Top bar: drag + title + status — single row, no overlap */}
      <header
        className="drag-region flex shrink-0 cursor-move items-center justify-between gap-4 border-b px-5 py-3"
        style={{ borderColor: "var(--nexa-divider)" }}
      >
        <span className="nexa-wordmark">NexaOS</span>
        <div
          className="shrink-0 rounded-full border border-white/15"
          style={{
            width: 10,
            height: 10,
            background: statusColor,
          }}
          title={isListening ? "Listening" : isConnected ? "Connected" : "Disconnected"}
        />
      </header>

      {/* Scrollable transcript / greeting */}
      <div
        ref={scrollRef}
        className={`custom-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden px-5 py-4 ${
          centerMain ? "items-center justify-center" : "items-stretch justify-end"
        }`}
      >
        {interimTranscript && hasInteracted ? (
          <p
            className="max-w-[580px] text-center text-[20px] font-normal leading-snug"
            style={{ color: "rgba(255,255,255,0.88)" }}
          >
            {interimTranscript}
          </p>
        ) : entries.length === 0 && !streamingText && !hasInteracted ? (
          <div className="nexa-greeting">Hello, {DISPLAY_NAME}.</div>
        ) : (
          <div className="flex w-full flex-col gap-1.5">
            {entries.map((entry) => (
              <div
                key={entry.id}
                className={`flex ${entry.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {entry.role === "console" ? (
                  <div
                    className="max-w-[90%] py-0.5 text-[11px] italic leading-snug"
                    style={{ color: "rgba(255,255,255,0.4)" }}
                  >
                    {entry.text}
                  </div>
                ) : (
                  <div
                    className="max-w-[80%] rounded-xl px-3 py-1.5 text-[13px] font-normal leading-normal"
                    style={{
                      color:
                        entry.role === "user"
                          ? "rgba(255,255,255,0.85)"
                          : "rgba(255,255,255,0.92)",
                      background:
                        entry.role === "user"
                          ? "var(--nexa-bubble-user)"
                          : "var(--nexa-bubble-assistant)",
                    }}
                  >
                    {entry.text}
                  </div>
                )}
              </div>
            ))}
            {streamingText && (
              <div className="flex justify-start">
                <div
                  className="max-w-[80%] rounded-xl px-3 py-1.5 text-[13px] font-normal leading-normal"
                  style={{
                    color: "rgba(255,255,255,0.92)",
                    background: "var(--nexa-bubble-assistant)",
                  }}
                >
                  {streamingText}
                  <span
                    className="ml-1 inline-block align-middle"
                    style={{
                      width: 2,
                      height: 14,
                      background: "rgba(255,255,255,0.85)",
                      animation: "blink 1s infinite",
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {error && (
        <div
          className="no-drag shrink-0 border-t px-4 py-2 text-center text-[11px] font-medium leading-snug"
          style={{
            borderColor: "rgba(248, 113, 113, 0.25)",
            background: "rgba(127, 29, 29, 0.35)",
            color: "rgba(255,255,255,0.9)",
          }}
        >
          {error}
        </div>
      )}

      {isListening && (
        <div className="no-drag shrink-0 px-5 pb-2">
          <AudioWaveform
            active={isListening}
            analyserRef={analyserRef}
            silenced={isMuted}
          />
        </div>
      )}

      <footer
        className="no-drag flex shrink-0 items-center justify-center gap-3 border-t py-4"
        style={{ borderColor: "var(--nexa-divider)" }}
      >
        {isListening && (
          <button
            type="button"
            onClick={toggleMute}
            className="flex h-[38px] w-[38px] items-center justify-center rounded-full transition-colors"
            style={{
              cursor: "pointer",
              background: isMuted ? "rgba(234, 179, 8, 0.25)" : "rgba(255, 255, 255, 0.08)",
              border: isMuted
                ? "1px solid rgba(234, 179, 8, 0.45)"
                : "1px solid rgba(255, 255, 255, 0.15)",
            }}
            aria-label={isMuted ? "Unmute microphone" : "Mute microphone"}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {isMuted ? (
                <>
                  <line x1="1" y1="1" x2="23" y2="23" />
                  <path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6" />
                  <path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2c0 .76-.12 1.5-.35 2.18" />
                  <line x1="12" y1="19" x2="12" y2="22" />
                  <line x1="8" y1="22" x2="16" y2="22" />
                </>
              ) : (
                <>
                  <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z" />
                  <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                  <line x1="12" y1="19" x2="12" y2="22" />
                  <line x1="8" y1="22" x2="16" y2="22" />
                </>
              )}
            </svg>
          </button>
        )}
        <MicButton
          isListening={isListening}
          onClick={handleMicClick}
          disabled={!isConnected}
        />
      </footer>
    </div>
  );
}
