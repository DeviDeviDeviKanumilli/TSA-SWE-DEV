import OpenAI from "openai";
import { v4 as uuidv4 } from "uuid";
import type { TTSProvider, ChunkCallback, DoneCallback } from "./types.js";

interface OpenAITTSConfig {
  apiKey: string;
  voice?: string;
  model?: string;
}

export class OpenAITTS implements TTSProvider {
  private client: OpenAI;
  private voice: string;
  private model: string;
  private onChunk: ChunkCallback | null = null;
  private onDone: DoneCallback | null = null;
  private activeContexts = new Set<string>();

  constructor(config: OpenAITTSConfig) {
    this.client = new OpenAI({ apiKey: config.apiKey });
    this.voice = config.voice ?? "nova";
    this.model = config.model ?? "tts-1";
  }

  async connect(): Promise<void> {
    // REST-based — no persistent connection needed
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
    if (!text.trim()) return;

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const response = await this.client.audio.speech.create({
        model: this.model,
        voice: this.voice as any,
        input: text,
        response_format: "pcm",
        speed: 1.0,
      });

      if (!this.activeContexts.has(contextId)) return;

      const arrayBuffer = await response.arrayBuffer();
      const base64 = Buffer.from(arrayBuffer).toString("base64");
      this.onChunk?.(contextId, base64);
    } catch (err) {
      console.error(
        "[OpenAI TTS] error:",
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
