# Complete reference — NexaOS / RCY (assistant-generated rollup)

This file **consolidates** everything produced in the planning and documentation pass: where to read details, how the repo behaves, and **operational gotchas** that are easy to miss. It does **not** replace the focused docs—use those for depth.

---

## 1. Documentation map (read in this order)

| Order | File | What it contains |
|-------|------|------------------|
| 1 | [README.md](./README.md) | Index of all files under `docs/` |
| 2 | [CLAUDE_CODE_INTRO.md](./CLAUDE_CODE_INTRO.md) | Pasteable Claude Code onboarding (file add/remove encouraged) |
| 3 | [NEXAOS.md](./NEXAOS.md) | Product story, features, architecture, agents, principles, roadmap |
| 4 | [FALLBACKS.md](./FALLBACKS.md) | **What works without Perplexity / ES / Stagehand / Anthropic** — matrix + minimal-key setups |
| 5 | [WEB_NAVIGATION.md](./WEB_NAVIGATION.md) | Perplexity vs Stagehand, Chrome window, tools, code paths |
| 6 | [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md) | Phased tasks **s01–s30** (docs + UI polish) |
| 7 | [nexaos_doc_alignment.plan.md](./nexaos_doc_alignment.plan.md) | Cursor-style export: YAML todos + full phase tables + mermaid |
| 8 | [agentverse.md](./agentverse.md) | Archived Fetch.ai / uAgents README (Python code not in tree) |
| 9 | [../PROJECT.md](../PROJECT.md) | Full technical architecture, env vars, data flow |
| 10 | [../visionimplementationplan.md](../visionimplementationplan.md) | Long-form accessibility / design history |

**Figures:** [figures/](./figures/) — **`example-ui-desktop-langgraph.png`** and **`example-ui-commerce-memory-perplexity.png`** (reference interactions documented in [NEXAOS.md](./NEXAOS.md#reference-example-interactions-ui-mock)); optional `stagehand-amazon-chrome.png` for the Stagehand window alone.

---

## 2. Repository scope (trimmed reference tree)

- **Ships in this repo:** `server/` (Node orchestrator) + `electron/` (voice overlay).
- **Removed from tree (by design):** Next.js `client/`, `visualizer/`, Python `agentverse/` sources. Notes preserved in `docs/agentverse.md` and `visionimplementationplan.md` where relevant.

---

## 3. Running the stack (minimal)

**Single command (from `TSA Project/` root):** `npm install && npm run install:all`, copy `server/.env.example` → `server/.env`, then **`npm run dev`** (starts server, `wait-on` :3001, then Electron). See [README.md](../README.md).

```bash
cd server && npm install && npm run dev    # :3001 only
cd electron && npm install && npm run dev  # Vite :5173 + Electron (uses existing server if up)
```

- **`server/.env`:** Required keys include `OPENAI_API_KEY`; optional Perplexity, Cartesia, Deepgram, Anthropic for full feature surface. Knowledge base is **local SQLite** (no cloud keys). **Do not commit real secrets.**
- **Electron** may auto-spawn the server if health check passes; see `electron/src/main.ts`.

---

## 4. Operational gotchas (from implementation notes)

### 4.1 `ELECTRON_RUN_AS_NODE` (Cursor / Electron-based IDEs)

Some terminals set **`ELECTRON_RUN_AS_NODE=1`**, which makes `require("electron")` return the binary path string instead of the API — **Electron crashes** with `app.whenReady` undefined.

**Fix:** `electron/package.json` scripts set `ELECTRON_RUN_AS_NODE=` for `dev:electron` and `start`. From a shell, you can run:

`ELECTRON_RUN_AS_NODE= npm run dev`

### 4.2 Speech-to-text (Electron)

STT runs in the **Electron renderer** via the **Chromium Web Speech API** (`useWebSpeechSTT.ts`). The server does **not** receive raw audio for transcription — only **`user_message`** text over Socket.io.

Optional: `VITE_STT_LANGUAGE` in `electron/.env` (e.g. `en-US`).

### 4.3 Stagehand vs text-only mode

If Stagehand fails to init (no `OPENAI_API_KEY`, Chrome issues, etc.), **`executionContext` is null** — Commerce/General run **without** browser tools; Perplexity may still work if configured.

### 4.4 Dual UI

Voice UI is the **Electron overlay**. Web pages render in a **separate Chrome/Chromium window** — expected, not a bug. See [WEB_NAVIGATION.md](./WEB_NAVIGATION.md).

### 4.5 Rate limiting (server)

- **REST:** `express-rate-limit` on `/api/chat` (e.g. window + max per docs in `server/src/index.ts`).
- **Sockets:** Custom limiter on `user_message` events in `server/src/socket/handler.ts`.

### 4.6 API error handling (graceful messages)

Several paths catch **401 / 429 / billing** style errors and return **spoken-friendly** messages instead of crashing: supervisor classifier, OpenAI-based agents, Anthropic desktop/documentation agents (when client exists). Exact strings live in the respective `server/src/agents/*.ts` files.

### 4.7 Electron main process fix

`electron/src/main.ts` **`toggleWindow`** was corrected to use `show()` / `hide()` (removed invalid `await` / undefined `fadeWindow`).

### 4.8 `chunked_data_pipe_upload_data_stream.cc` / `OnSizeReceived failed with Error: -2`

You may see many lines like this in the terminal when running Electron:

`ERROR:chunked_data_pipe_upload_data_stream.cc(217)] OnSizeReceived failed with Error: -2`

- **What it is:** Internal **Chromium** logging for a **chunked network upload** (data pipe). It is **not** from your app’s JavaScript directly.
- **Common triggers:** **Web Speech API** (cloud speech backends often stream audio), **Vite dev server** / HMR, or other background requests. The repeats every few hundred ms often line up with **mic / speech** activity.
- **What to do:** If **voice still works**, you can usually **ignore** it. If speech fails, check **network**, **VPN/firewall**, and **mic permissions**. Updating **Electron** later can reduce noise if a newer Chromium fixes the path.
- **Not actionable in repo code:** There is no small app change that cleanly “fixes” this; it’s engine-level.

---

## 5. TTS / STT provider layout (server)

- **TTS:** `server/src/tts/openai.ts` (+ `types.ts`); Cartesia in `cartesia.ts` when configured.
- **STT:** Client-side Web Speech in Electron; `server/src/stt/deepgram.ts` exists for a possible future server-relay path (not wired in the default socket handler).

---

## 6. Branding notes

- **NexaOS** — product / UI name.
- **RCY Voice Agent Platform** — platform / repo lineage name (still appears in `PROJECT.md` title).
- **VisionOS** — replaced with **Nexa** / **NexaOS** in docs and UI wording where applicable; **Apple visionOS** (OS) is unrelated—avoid confusion in prose.

---

## 7. UI direction (reference mock)

Target: **glass** card, **indigo/purple** atmosphere, thin **border**, **NexaOS** wordmark, centered **greeting**, **status dot**, **mic** with glow when listening. Concrete CSS/Electron steps: [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md) phases 4–6.

---

## 8. Duplicate plan file outside `TSA Project/`

If you still have **`nexaos_doc_alignment_4ff64bac.plan.md`** sitting next to the `TSA Project/` folder (repo parent), it is **superseded** by:

- `TSA Project/docs/nexaos_doc_alignment.plan.md` (full Cursor export)
- `TSA Project/docs/IMPLEMENTATION_PLAN.md` (s01–s30 checklist)

Safe to **delete** the parent-level copy to avoid drift.

---

## 9. Changelog-style summary (what was added when)

- Comprehensive **PROJECT.md**-style technical doc existed; **NEXAOS** / **WEB_NAVIGATION** / **IMPLEMENTATION_PLAN** / **docs README** / **figures** were added as the product-facing layer.
- **visionimplementationplan.md** got a pointer block to `docs/*`.
- **PROJECT.md** / **README.md** link into `docs/` from the top and file tree.

---

*End of rollup. Prefer editing the linked focused docs for permanent truth; update this file when you introduce new gotchas or rename paths.*
