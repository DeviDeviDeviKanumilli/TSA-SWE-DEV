/**
 * Smoke test: connect to Socket.IO, emit user_message, observe core events.
 * Run with server up, e.g. TEST=true PORT=30333 npx tsx src/index.ts
 *
 * Usage: npx tsx scripts/smoke-socket.ts [http://127.0.0.1:30333]
 */
import { io } from "socket.io-client";

const url = process.argv[2] ?? "http://127.0.0.1:30333";
const events: string[] = [];

const s = io(url, { transports: ["websocket"], timeout: 15_000 });

s.on("connect", () => {
  events.push("connect");
  s.emit("user_message", { text: "smoke test one two" });
});

s.on("status", (p: { state: string }) => {
  events.push(`status:${p.state}`);
});

s.on("console_log", () => events.push("console_log"));
s.on("audio_chunk", () => events.push("audio_chunk"));
s.on("audio_done", () => events.push("audio_done"));
s.on("interim_text", () => events.push("interim_text"));

s.on("error", (e: { message?: string }) => {
  events.push(`socket_error:${e?.message ?? "?"}`);
});

s.on("connect_error", (e: Error) => {
  console.error("CONNECT_ERROR", e.message);
  process.exit(2);
});

const deadline = 15_000;
setTimeout(() => {
  console.log("EVENTS:", events.join(" | "));
  const ok =
    events.includes("connect") &&
    events.some((e) => e.startsWith("status:"));
  s.close();
  process.exit(ok ? 0 : 1);
}, deadline);
