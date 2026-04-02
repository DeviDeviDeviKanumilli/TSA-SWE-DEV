# NexaOS / RCY Voice Agent (reference)

**NexaOS** — lean voice-first stack: **Node server** (`server/`) + **Electron overlay** (`electron/`). Product narrative and screenshots: **`docs/NEXAOS.md`**. Full architecture: **`PROJECT.md`**.

Web shopping and browsing use a **separate visible Chrome window** (Stagehand) while you talk to the glass overlay — not a browser embedded in the card.

## Quick start (recommended — one command)

From **`TSA Project/`** (this folder):

```bash
npm install                    # installs root dev tools (concurrently, wait-on)
npm run install:all            # server + electron dependencies
cp server/.env.example server/.env   # then add OPENAI_API_KEY (and others you need)
npm run dev                    # starts server, waits for :3001, then Electron + Vite
```

Electron’s main process will **reuse** the server started above (it waits up to ~10s before spawning its own, so you usually get a single server).

**Demo without API spend:** use `npm run dev:test` (sets `TEST=true` on the server for canned TTS sequences). You still need **`OPENAI_API_KEY`** in `server/.env` for TTS (and agents) unless you rely on test mode only; **STT** uses the built-in Web Speech path in Electron (no OpenAI STT).

**Alternate — two terminals**

```bash
cd server && npm install && npm run dev    # :3001
cd electron && npm install && npm run dev  # Vite :5173 + Electron (picks up existing server)
```

If your IDE sets `ELECTRON_RUN_AS_NODE`, the electron `package.json` scripts clear it for `dev:electron` / `start`.

**Electron only (it spawns the server):** `cd electron && npm install && npm run dev` — only if `server/` exists at `electron/../../server` relative to compiled `main.js` (default layout).

**Attach Electron to an already-managed server:** `NEXAOS_SKIP_SERVER_SPAWN=1 npm run dev` inside `electron/` — fails fast if nothing is listening on `3001`.

### Speech-to-text (STT)

The Electron overlay uses the **Chromium Web Speech API** (`SpeechRecognition`) — native to the browser shell, **no OpenAI STT** and no audio sent to your server for transcription. The server only receives finished text as `user_message`. Optional: `electron/.env` → `VITE_STT_LANGUAGE=en-US` (see `electron/.env.example`). **`OPENAI_API_KEY`** is still used for agents and TTS.

## Docs (kept for future work)

| File | Purpose |
|------|---------|
| `docs/README.md` | **Index** of everything under `docs/` |
| `docs/CLAUDE_CODE_INTRO.md` | **Claude Code** — pasteable session intro (+ file add/remove OK) |
| `docs/FALLBACKS.md` | **No Perplexity / ES / Stagehand / Anthropic** — what still works |
| `docs/COMPLETE_REFERENCE.md` | **Full rollup** (planning + Electron/STT/Stagehand gotchas) |
| `docs/NEXAOS.md` | **Product overview** + **reference UI example interactions** (`docs/figures/`) |
| `docs/WEB_NAVIGATION.md` | **Web automation** (Stagehand, Perplexity, dual UI) |
| `docs/IMPLEMENTATION_PLAN.md` | **Phased implementation plan** (steps 1–30) |
| `docs/nexaos_doc_alignment.plan.md` | Cursor plan export (YAML todos + full phases) |
| `PROJECT.md` | System design, data flow, dependencies |
| `visionimplementationplan.md` | Extended product / accessibility plan |
| `docs/agentverse.md` | Archived Agentverse README (Python code removed from tree) |
