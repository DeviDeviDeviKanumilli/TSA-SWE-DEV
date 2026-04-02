# Claude Code — session intro (paste at start)

Copy everything below the line into a new Claude Code conversation (adjust the **Your job** line).

---

You’re working in the **TSA / RCY Voice Agent** repo (product name in docs: **NexaOS**): a **voice-first** assistant for blind/VI users and anyone who wants **intent-driven** desktop + web help.

**What ships here:** `server/` (Node, Express, Socket.io, LangGraph supervisor) + `electron/` (frameless voice overlay). There is **no** Next.js client or Python Agentverse in this tree anymore.

**If stuck:** Re-read **`PROJECT.md`**, **`docs/FALLBACKS.md`**, and the focused docs under **`docs/`**; trace the socket + agent flow from `server/src/index.ts` and `server/src/socket/handler.ts`.

**Core loop:** User speaks → STT → supervisor **classifies** intent → runs **Commerce / Coding / Desktop / Documentation / General** agent → streaming TTS. **Barge-in** cancels speech and in-flight work.

**Important architecture:**
- **Web:** Two paths — **Perplexity Sonar** (`web_search` tool, optional) vs **Stagehand** (real visible Chrome: navigate / click / extract). Voice UI is **Electron**; pages are a **separate browser window** (“dual UI”).
- **Memory:** **SQLite** knowledge base (`data/kb.sqlite` by default); if init fails, no KB retrieval.
- **Desktop / Apple Notes:** **Anthropic Computer Use** + macOS control; if `ANTHROPIC_API_KEY` is missing, those agents degrade with a spoken “unavailable” message.
- **Graceful degradation:** Missing keys or failed init (Stagehand, ES) → server still runs with fewer tools. Read **`docs/FALLBACKS.md`** for the full matrix.

**Read first (in order):**
1. `PROJECT.md` — env vars, data flow, file layout  
2. `docs/NEXAOS.md` — product + reference UI examples under `docs/figures/`  
3. `docs/WEB_NAVIGATION.md` — Perplexity vs Stagehand, code pointers  
4. `docs/FALLBACKS.md` — what works without Perplexity / ES / Stagehand / Anthropic  
5. `docs/README.md` — index of all `docs/`

**Constraints / gotchas:**
- **`OPENAI_API_KEY`** is effectively required for supervisor, Stagehand, and the default OpenAI TTS/STT path on the socket handler.  
- **`ELECTRON_RUN_AS_NODE`** in some terminals breaks Electron; `electron/package.json` scripts try to clear it.  
- **`TEST=true`** skips Stagehand + ES and uses canned socket responses.

**File changes — you are explicitly allowed to:**
- **Add, remove, rename, or split files** as much as needed to complete the work cleanly (new modules, tests, docs, assets).  
- **Delete dead code, obsolete docs, or duplicate configs** when you confirm they are unused.  
- **Refactor across the tree** (`server/`, `electron/`, `docs/`) when it reduces complexity or fixes bugs—don’t limit yourself to single-file patches if a broader change is correct.  
- **Update `package.json` / lockfiles** when dependencies change; keep builds passing (`server` and `electron` as applicable).

**Still:** don’t commit real secrets; prefer matching existing patterns; update **`docs/`** and **`PROJECT.md`** when behavior or env vars change.

**Your job in this session:** *[replace with your task — e.g. implement steps from `docs/IMPLEMENTATION_PLAN.md`, fix a bug, add a feature]*

---

*This file lives at `docs/CLAUDE_CODE_INTRO.md` — edit the template here and re-paste into Claude Code as needed.*
