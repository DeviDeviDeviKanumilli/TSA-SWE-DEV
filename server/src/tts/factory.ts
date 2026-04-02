import type { TTSProvider } from "./types.js";
import { OpenAITTS } from "./openai.js";
import { ElevenLabsTTS } from "./elevenlabs.js";

/**
 * Voice TTS for the socket pipeline.
 * - If `ELEVENLABS_API_KEY` is set → ElevenLabs (pcm_24000).
 * - Else → OpenAI `tts-1` (requires `OPENAI_API_KEY`).
 *
 * Override: `TTS_PROVIDER=openai` forces OpenAI even when ElevenLabs key exists.
 */
export function createVoiceTTS(): TTSProvider {
  const forceOpenAI = process.env.TTS_PROVIDER === "openai";
  const elevenKey = process.env.ELEVENLABS_API_KEY?.trim();

  if (!forceOpenAI && elevenKey) {
    return new ElevenLabsTTS({
      apiKey: elevenKey,
      voiceId: process.env.ELEVENLABS_VOICE_ID?.trim() || undefined,
      modelId: process.env.ELEVENLABS_MODEL_ID?.trim() || undefined,
    });
  }

  return new OpenAITTS({
    apiKey: process.env.OPENAI_API_KEY || "",
    voice: process.env.OPENAI_TTS_VOICE || "nova",
    model: process.env.OPENAI_TTS_MODEL || "tts-1",
  });
}

export function voiceTTSLabel(): "elevenlabs" | "openai" {
  const forceOpenAI = process.env.TTS_PROVIDER === "openai";
  const elevenKey = process.env.ELEVENLABS_API_KEY?.trim();
  if (!forceOpenAI && elevenKey) return "elevenlabs";
  return "openai";
}
