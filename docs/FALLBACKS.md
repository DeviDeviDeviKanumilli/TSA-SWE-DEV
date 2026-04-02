# Fallback plans — optional services & degradation

When API keys or services are missing, the server is designed to **keep running** with reduced capabilities. This page is the **single checklist** for “what still works” and **what to do instead**.

**Implementation entry points:** [`server/src/index.ts`](../server/src/index.ts) (Stagehand + SQLite KB init), [`server/src/socket/handler.ts`](../server/src/socket/handler.ts) (`user_message` + TTS), [`electron/src/hooks/useWebSpeechSTT.ts`](../electron/src/hooks/useWebSpeechSTT.ts) (STT), [`server/src/agents/tools.ts`](../server/src/agents/tools.ts) (`web_search`), [`server/src/lib/stagehand.ts`](../server/src/lib/stagehand.ts), [`server/src/lib/knowledge.ts`](../server/src/lib/knowledge.ts).

---

## Quick matrix

| Capability | Turned on when | If unavailable | Fallback plan |
|------------|----------------|----------------|---------------|
| **Browser tools** (Stagehand) | `OPENAI_API_KEY` set, `TEST≠true`, init succeeds | Init fails or key missing | **No** `navigate_to_url` / `click_element` / `extract_data`. Commerce/General use **conversation + model knowledge** only unless another tool applies. **Workaround:** ask the user to paste URLs or use `/api/chat` text path; for “search,” rely on **manual browsing** outside the agent. |
| **Web search tool** (Perplexity Sonar) | `PERPLEXITY_API_KEY` set | Key empty | `web_search` tool **not registered** ([`createSearchTools()`](../server/src/agents/tools.ts) returns `[]`). **Workaround:** use **Stagehand** to open a search engine or retailer and **extract** results (slower, more fragile). |
| **Knowledge base** (SQLite) | Server starts, `TEST≠true`, DB open succeeds (`data/kb.sqlite` or `SQLITE_DB_PATH`) | Disk/permissions error or init throws | KB **disabled**; `elastic_hits`-style memory **empty**. Agents run **without** retrieved personal/profile context. **Workaround:** put critical facts in the **current utterance**; fix path/permissions or set `SQLITE_DB_PATH` to a writable location. |
| **Desktop agent** (Anthropic Computer Use) | `ANTHROPIC_API_KEY` set | Missing | Agent returns a **spoken “unavailable”** style message ([`desktop.ts`](../server/src/agents/desktop.ts)). **Workaround:** manual desktop control; or route task to **coding** agent if it’s file/shell-only. |
| **Documentation agent** (Notes + CUA) | `ANTHROPIC_API_KEY` set | Missing | Same pattern as desktop — CUA path unavailable. **Workaround:** use **coding** agent or manual Notes. |
| **Supervisor / text agents** | `OPENAI_API_KEY` | Missing | Classification and OpenAI-based agents **fail** (hard requirement for core LLM). **Workaround:** none in current code — set `OPENAI_API_KEY`. |
| **Voice TTS (socket path)** | **`ELEVENLABS_API_KEY`** → ElevenLabs; else **`OPENAI_API_KEY`** → OpenAI (`createVoiceTTS` in [`factory.ts`](../server/src/tts/factory.ts)) | Missing / invalid for the active provider | No speech or HTTP errors in logs. **Workaround:** set the other provider’s key, or `TTS_PROVIDER=openai` with a valid OpenAI key. |
| **Voice STT (Electron)** | Chromium Web Speech API + mic permission | API unavailable / blocked | STT fails in overlay. **Workaround:** grant mic + speech permissions; try another language via `VITE_STT_LANGUAGE`; or send text via **`user_message`** if supported. |
| **Test / CI mode** | `TEST=true` | — | **Skips** Stagehand + SQLite KB init; **canned** responses for socket tests ([`test/responses.ts`](../server/src/test/responses.ts)). Use for **no external keys** smoke only — not full product behavior. |

---

## Layered fallback (typical “minimal keys” setups)

### A — Only `OPENAI_API_KEY`

- Voice + supervisor + Commerce/General **reasoning** work.
- **Perplexity:** off → no `web_search`.
- **Stagehand:** on if init succeeds → **browser tools** available.
- **SQLite KB:** off (init failed) → no long-term KB retrieval.
- **Desktop / Documentation:** off without Anthropic → classify those intents but agent **cannot** execute CUA.

### B — `OPENAI_API_KEY` + Stagehand fails (Chrome, network, etc.)

- Same as A but **no browser tools** — commerce/general are **text-only** for web actions.
- **Workaround:** Perplexity would help for Q&A but still wouldn’t click; without both, web tasks are **descriptive only**.

### C — No Perplexity, yes OpenAI + Stagehand

- This is a **supported** setup: use **navigate / click / extract** for anything that needed Sonar.

### D — `TEST=true`

- No Stagehand, no KB; predictable canned sequences — good for **Electron/UI** or pipeline wiring without billing.

---

## Optional audio providers (code vs default path)

The repo includes **`tts/cartesia.ts`** and **`stt/deepgram.ts`**. The **Socket.io voice handler** uses **`createVoiceTTS()`** ([`tts/factory.ts`](../server/src/tts/factory.ts)): **ElevenLabs** when `ELEVENLABS_API_KEY` is set, otherwise **OpenAI TTS**. **STT** is **client-side Web Speech** in Electron ([`useWebSpeechSTT.ts`](../electron/src/hooks/useWebSpeechSTT.ts)); the server only receives `user_message` text. Cartesia/Deepgram remain **optional modules** not selected in the factory by default.

---

## Related docs

- [WEB_NAVIGATION.md](./WEB_NAVIGATION.md) — Perplexity vs Stagehand, dual UI  
- [COMPLETE_REFERENCE.md](./COMPLETE_REFERENCE.md) — Runbook gotchas (STT format, `ELECTRON_RUN_AS_NODE`, etc.)  
- [PROJECT.md](../PROJECT.md) — Full env var list and architecture  
- [NEXAOS.md](./NEXAOS.md) — Product-level “graceful degradation” summary  

---

*Update this file when init logic or env requirements change (e.g. new search provider or handler-level TTS selection).*
