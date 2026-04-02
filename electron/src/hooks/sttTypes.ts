import type { RefObject } from "react";

/** Shared shape for all speech-to-text hooks (OpenAI, Web Speech, Hugging Face). */
export interface VoiceSTTReturn {
  isListening: boolean;
  interimTranscript: string;
  startListening: () => void;
  stopListening: () => void;
  isSupported: boolean;
  isMuted: boolean;
  toggleMute: () => void;
  analyserRef: RefObject<AnalyserNode | null>;
  /** openai | web-speech | huggingface */
  sttProviderId: string;
}
