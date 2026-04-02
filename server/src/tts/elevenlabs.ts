import { v4 as uuidv4 } from "uuid";
import type { TTSProvider, ChunkCallback, DoneCallback } from "./types.js";

const ELEVEN_BASE = "https://api.elevenlabs.io/v1";

export interface ElevenLabsTTSConfig {
  apiKey: string;
  /** Default: Rachel — override with your voice ID from ElevenLabs dashboard */
  voiceId?: string;
  modelId?: string;
}

/**
 * ElevenLabs REST TTS — PCM s16le @ 24kHz (output_format=pcm_24000) to match
 * the Electron client's useAudioPlayer decoder.
 */
export class ElevenLabsTTS implements TTSProvider {
  private apiKey: string;
  private voiceId: string;
  private modelId: string;
  private onChunk: ChunkCallback | null = null;
  private onDone: DoneCallback | null = null;
  private activeContexts = new Set<string>();

  constructor(config: ElevenLabsTTSConfig) {
    this.apiKey = config.apiKey;
    this.voiceId = config.voiceId ?? "21m00Tcm4TlvDq8ikWAM";
    this.modelId = config.modelId ?? "eleven_multilingual_v2";
  }

  async connect(): Promise<void> {
    // REST — no persistent session
  }

  setCallbacks(onChunk: ChunkCallback, onDone: DoneCallback): void {
    this.onChunk = onChunk;
    this.onDone = onDone;
  }

  createContext(): string {
    const ctxId = uuidv4();
    this.activeContexts.add(ctxId);
    return ctxId;
  }

  async sendChunk(
    contextId: string,
    text: string,
    _continueTurn: boolean,
  ): Promise<void> {
    if (!this.activeContexts.has(contextId)) return;
    const trimmed = text.trim();
    if (!trimmed) return;

    const url = `${ELEVEN_BASE}/text-to-speech/${encodeURIComponent(this.voiceId)}?output_format=pcm_24000`;

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "xi-api-key": this.apiKey,
          "Content-Type": "application/json",
          Accept: "audio/pcm",
        },
        body: JSON.stringify({
          text: trimmed,
          model_id: this.modelId,
        }),
      });

      if (!res.ok) {
        const errBody = await res.text();
        console.error(
          `[ElevenLabs TTS] HTTP ${res.status}:`,
          errBody.slice(0, 500),
        );
        return;
      }

      if (!this.activeContexts.has(contextId)) return;

      const arrayBuffer = await res.arrayBuffer();
      if (arrayBuffer.byteLength === 0) return;

      const base64 = Buffer.from(arrayBuffer).toString("base64");
      this.onChunk?.(contextId, base64);
    } catch (err) {
      console.error(
        "[ElevenLabs TTS] error:",
        err instanceof Error ? err.message : err,
      );
    }
  }

  async finalizeContext(contextId: string): Promise<void> {
    if (!this.activeContexts.has(contextId)) return;
    this.activeContexts.delete(contextId);
    this.onDone?.(contextId);
  }

  cancelContext(contextId: string): void {
    this.activeContexts.delete(contextId);
  }

  disconnect(): void {
    this.activeContexts.clear();
  }
}
