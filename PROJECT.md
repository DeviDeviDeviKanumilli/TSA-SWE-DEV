# NexaOS / RCY Voice Agent Platform

**Product overview:** [docs/NEXAOS.md](docs/NEXAOS.md) · **Web automation:** [docs/WEB_NAVIGATION.md](docs/WEB_NAVIGATION.md) · **Fallbacks (no Perplexity / SQLite KB / etc.):** [docs/FALLBACKS.md](docs/FALLBACKS.md) · **Full rollup + gotchas:** [docs/COMPLETE_REFERENCE.md](docs/COMPLETE_REFERENCE.md) · **Doc index:** [docs/README.md](docs/README.md)

**NexaOS** is the user-facing product name for this stack: a voice-first accessible browser and desktop agent for blind and visually impaired users (and anyone who benefits from intent-driven control). The user speaks, the system listens via Chromium Web Speech API in the Electron overlay, routes intent through a LangGraph supervisor to specialized AI agents (shopping, coding, desktop control, note-taking, general browsing), executes real browser and desktop actions, and speaks results back via OpenAI TTS.

---

## Architecture Overview

```
Client Layer                         Server Layer                              Agent Layer
(Electron overlay)                   (Express + Socket.io)                     (LangGraph)
                                                                               
  Mic capture (Web Speech)              VoicePipeline                             Supervisor
  Final text ──Socket.io──►  user_message  ──►  classify (gpt-4.1-mini)
  OpenAI TTS playback  ◄──audio──  OpenAI TTS       ◄──  5-way routing
  Transcript UI                       Session state                            
                                      SQLite knowledge base                  ┌─────────────┐
                                                                               │ Commerce    │ → Stagehand + Perplexity + KB
                                                                               │ Coding      │ → File I/O + Shell
                                                                               │ Desktop     │ → Anthropic CUA + JXA
                                                                               │ Documentation│ → Anthropic CUA (Apple Notes)
                                                                               │ General     │ → Stagehand + Perplexity + KB
                                                                               └─────────────┘
```

*Caption — **Client in this repository:** Electron overlay only (voice + transcript). Web pages from agents run in a **separate visible Chrome/Chromium** window (Stagehand), not inside the glass card. See [docs/WEB_NAVIGATION.md](docs/WEB_NAVIGATION.md) (dual UI).*

**Not in this repository:** Next.js web client, Three.js visualizer, and Python Agentverse sources (archived notes in [docs/agentverse.md](docs/agentverse.md)).

---

## Web navigation (Stagehand + optional Perplexity)

High-level behavior for engineers (full detail: [docs/WEB_NAVIGATION.md](docs/WEB_NAVIGATION.md), [docs/NEXAOS.md](docs/NEXAOS.md)):

- **Browser tools** (when `ExecutionContext` exists): `navigate_to_url`, `click_element`, `extract_data` — defined in [`server/src/agents/tools.ts`](server/src/agents/tools.ts), backed by [`server/src/lib/stagehand.ts`](server/src/lib/stagehand.ts).
- **Visible browser:** Local Chrome (preferred on macOS/Linux when installed) or bundled Chromium. Default **windowed**; set **`STAGEHAND_HEADLESS=true`** for servers without a display.
- **Perplexity** `web_search` tool: same `tools.ts` / `createSearchTools()` — **optional** if `PERPLEXITY_API_KEY` is unset; agents fall back to browser-only flows when needed.
- **Degradation:** If Stagehand fails to initialize, `executionContext` is `null` — Commerce/General agents run **without** browser tools ([docs/FALLBACKS.md](docs/FALLBACKS.md)).

---

## Project Structure

```
TSA Project/
├── package.json               Root scripts: npm run dev (server + Electron), install:all
├── server/                    Node.js backend (Express + Socket.io)
│   ├── src/
│   │   ├── index.ts           Entry point: Express, Socket.io, Stagehand + SQLite KB init
│   │   ├── socket/
│   │   │   └── handler.ts     Socket connection handler (per-client state, supervisor dispatch)
│   │   ├── agents/
│   │   │   ├── supervisor.ts  LangGraph StateGraph: classify → 5-way routing → recheck → format
│   │   │   ├── commerce.ts    Shopping agent (ReAct loop, browser + search + KB tools)
│   │   │   ├── coding.ts      Coding agent (ReAct loop, file I/O + shell + search tools)
│   │   │   ├── desktop.ts     Desktop agent (Anthropic CUA, macOS mouse/keyboard/screenshot)
│   │   │   ├── documentation.ts  Apple Notes agent (Anthropic CUA, Spotlight → Notes → type)
│   │   │   ├── general.ts     General agent (ReAct loop, browser + search + KB tools)
│   │   │   └── tools.ts       Tool factories: browser, search, knowledge, coding
│   │   ├── pipeline/
│   │   │   └── voicePipeline.ts  TTS sentence splitting, interim speech, abort/barge-in
│   │   ├── tts/
│   │   │   ├── openai.ts      OpenAI TTS via WebSocket (PCM s16le @ 24kHz)
│   │   │   ├── cartesia.ts    Cartesia TTS via WebSocket (PCM s16le @ 24kHz)
│   │   │   └── types.ts       TTSProvider interface
│   │   ├── stt/
│   │   │   ├── (STT in Electron: Web Speech API — no server relay)
│   │   │   └── deepgram.ts    Deepgram Nova-3 STT
│   │   ├── llm/
│   │   │   ├── index.ts       LLM provider factory
│   │   │   ├── types.ts       LLMProvider / Message interfaces
│   │   │   ├── openai.ts      OpenAI streaming provider (gpt-4.1-mini)
│   │   │   ├── gemini.ts      Gemini provider (gemini-2.5-flash)
│   │   │   └── anthropic.ts   Anthropic provider (claude-3-haiku)
│   │   ├── lib/
│   │   │   ├── stagehand.ts   Stagehand singleton + ExecutionContext wrapper
│   │   │   ├── knowledge.ts     Local SQLite knowledge base (profiles, visits, products, chat)
│   │   │   ├── computerControl.ts  macOS native control (JXA + AppleScript + screencapture)
│   │   │   └── computerActions.ts  Action mapper for CUA
│   │   ├── test/
│   │   │   └── responses.ts   Canned demo sequences (TEST=true mode)
│   │   └── types/
│   │       └── index.ts       All shared TypeScript types
│   ├── data/
│   │   └── seed-user-profile.json  Demo user profile (seeded into SQLite when new session)
│   └── package.json
│
├── electron/                  Electron desktop overlay (liquid glass)
│   ├── src/
│   │   ├── main.ts            Electron main process: server auto-spawn, hotkey, tray
│   │   ├── preload.ts         IPC bridge (toggleOverlay, setClickThrough, onServerStatus)
│   │   ├── main.tsx           React entry point
│   │   ├── App.tsx            Flat panel shell + VoiceAgent
│   │   ├── components/        VoiceAgent, MicButton, StatusIndicator, Transcript
│   │   ├── hooks/             useSocket, useWebSpeechSTT, useAudioPlayer
│   │   └── lib/types.ts       Types with "console" role for TranscriptEntry
│   └── package.json
│
├── docs/
│   ├── README.md              Index of all documentation in docs/
│   ├── CLAUDE_CODE_INTRO.md   Pasteable Claude Code onboarding prompt
│   ├── COMPLETE_REFERENCE.md  Rollup: planning output + operational gotchas
│   ├── NEXAOS.md              Product overview (NexaOS / RCY)
│   ├── FALLBACKS.md           Optional APIs off: degradation matrix + minimal-key setups
│   ├── WEB_NAVIGATION.md      Stagehand + Perplexity + dual UI (technical)
│   ├── IMPLEMENTATION_PLAN.md Phased NexaOS docs + UI plan (steps 1–30)
│   ├── nexaos_doc_alignment.plan.md  Full Cursor plan export (YAML + phases)
│   ├── figures/               example-ui-*.png (reference interactions in NEXAOS.md); optional stagehand-amazon-chrome.png
│   └── agentverse.md          Archived Agentverse README (Python sources removed)
│
├── README.md                  Quick start + pointer to docs
├── PROJECT.md                 This file
└── visionimplementationplan.md  Extended architecture + design decisions document
```

---

## LangGraph Supervisor

The supervisor is a compiled `StateGraph` that routes every user message to the correct agent. It is compiled once at server start and reused across all socket connections.

**Graph flow:**

```
START → classify → [conditional: commerce|coding|desktop|documentation|general]
      → agent runs → recheck → [if compound task: route to second agent]
      → formatResponse → END
```

**Classify node** uses `gpt-4.1-mini` (temperature 0, max 256 tokens) to produce a JSON classification:

```typescript
{
  category: "commerce" | "coding" | "desktop" | "documentation" | "general",
  secondaryCategory?: AgentCategory | null,  // for compound tasks
  primaryTask?: string,                      // scoped instruction for first agent
  secondaryTask?: string,                    // scoped instruction for second agent
  subIntent: string,                         // e.g. "product_search", "open_app"
  secondarySubIntent?: string,
  entities: Record<string, unknown>
}
```

**Compound task chaining**: if `secondaryCategory` is set, the `recheckNode` routes to a second agent after the first completes. Example: "open VS Code and write a Java function" classifies as `desktop` (primary) + `coding` (secondary). The desktop agent opens VS Code, then the coding agent writes the function.

**Classification + memory fetch run in parallel** (zero added latency): while `gpt-4.1-mini` classifies, `kb.fetchMemoryContext()` queries the local SQLite knowledge base for relevant browsing/product/conversation history (tokenized `LIKE` search). Both results are available by the time the agent node runs.

**Format response node** strips markdown, URLs, list markers, and ensures punctuation for clean TTS output.

---

## Agents

### Commerce Agent (`commerce.ts`)

- **Model**: `gpt-4.1` (temperature 0.3, max 1024 tokens)
- **Tools**: `web_search` (Perplexity Sonar), `navigate_to_url`, `click_element`, `extract_data`, `observe_page`, `search_browsing_history`, `search_products_viewed`, `search_conversation_history`
- **Max tool steps**: 10
- **Behavior**: Uses `web_search` first for product research. Only navigates to browser for cart/checkout interactions. Tracks user budget from profile. Presents top 3 results with ordinal references. Numbers spoken as words.
- **Auto-indexing**: Every navigation and extraction is fire-and-forget indexed to SQLite (page visits + individual products).
- **Interim speech**: Contextual phrases per tool ("Opening Amazon.", "Searching the web.", "Adding to cart.").

### Coding Agent (`coding.ts`)

- **Model**: `gpt-4.1` (temperature 0.3, max 1024 tokens)
- **Tools**: `read_file`, `write_file`, `edit_file`, `run_command`, `list_directory`, `search_code`, `web_search`
- **Max tool steps**: 10
- **Behavior**: All file operations sandboxed to workspace directory via `resolveSafe()` (prevents path traversal). Reads files before editing. Runs commands with 30s timeout and 8KB output limit. Describes code conversationally for blind users.

### Desktop Agent (`desktop.ts`)

- **Model**: `claude-sonnet-4-5-20250929` via Anthropic SDK directly (not LangChain)
- **API**: Anthropic Computer Use beta (`computer-use-2025-01-24`)
- **Tool**: `computer_20250124` with `display_width_px`/`display_height_px` scaled to maintain aspect ratio within 1280x800
- **Max iterations**: 15
- **Execution**: `computerControl.ts` provides native macOS control via JXA (CoreGraphics mouse events), AppleScript (keyboard input via System Events), and `screencapture` + `sips` for screenshots.
- **Actions**: screenshot, left_click, right_click, double_click, mouse_move, type, key, scroll, left_click_drag, wait
- **Mode switching**: `isCodingIntent()` checks the subIntent to select between `DESKTOP_SYSTEM_PROMPT` (general) and `CODING_DESKTOP_PROMPT` (coding-specific).
- **Rule**: Always use Spotlight (`Cmd+Space`) to open apps. Never trust visual identification of app icons.

### Documentation Agent (`documentation.ts`)

- **Model**: `claude-sonnet-4-5-20250929` via Anthropic SDK
- **API**: Anthropic Computer Use beta (`computer-use-2025-01-24`)
- **Max iterations**: 10
- **Purpose**: Opens Apple Notes via Spotlight and creates notes. Optimized for speed: batches multiple tool calls per response (Spotlight sequence in one response, `Cmd+N` + typing in one response). Uses clipboard paste for text over 100 characters.
- **Routing**: Anything involving Apple Notes is classified as "documentation" (not "desktop"), including compound requests like "open Notes and write X".

### General Agent (`general.ts`)

- **Model**: `gpt-4.1` (temperature 0.3, max 1024 tokens)
- **Tools**: Same as Commerce (browser + search + knowledge tools)
- **Max tool steps**: 10
- **Behavior**: Spatial page description (layouts as physical spaces, not DOM order). Uses `web_search` for factual questions. Browser navigation for visiting specific sites, reading articles, filling forms. Auto-indexes page visits to SQLite.

---

## Tool System (`tools.ts`)

Four tool factory functions, each returning `DynamicStructuredTool[]`:

| Factory | Tools | Used By |
|---------|-------|---------|
| `createSearchTools()` | `web_search` (Perplexity Sonar API) | Commerce, Coding, General |
| `createBrowserTools(ctx)` | `navigate_to_url`, `click_element`, `extract_data`, `observe_page` | Commerce, General |
| `createKnowledgeTools(kb, sessionId)` | `search_browsing_history`, `search_products_viewed`, `search_conversation_history` | Commerce, General |
| `createCodingTools(workspacePath)` | `read_file`, `write_file`, `edit_file`, `run_command`, `list_directory`, `search_code` | Coding |

`click_element` runs `observe()` before `act()` to cache element location for more reliable interaction.

---

## Voice Pipeline (`voicePipeline.ts`)

The `VoicePipeline` class manages text-to-speech streaming and the state machine.

**State machine**: `idle` → `thinking` → `speaking` → `idle`

**Two modes**:
1. `processSupervisorResponse(text)` — Takes complete text from the supervisor, splits into sentences, streams each through TTS. Used for agent responses.
2. `processMessage(text)` — Streams LLM tokens in real-time with sentence-boundary detection feeding TTS as sentences complete. Used for direct LLM streaming (not currently used in supervisor path).

**Sentence splitting**:
- Sentence boundaries (`[.?!]\s`): always flush
- Clause boundaries (`[,;:]\s`): flush if buffer exceeds 40 chars (first chunk) or 60 chars (subsequent)
- Hard flush at 150 chars: break at last space

**Interim speech** (`speakInterim(text)`):
- Creates a separate TTS context so it doesn't interfere with the main response audio
- Throttled: 2s global cooldown, 4s dedup cooldown for identical phrases
- Used by agents to speak status updates during multi-step browser/desktop operations

**Barge-in**: `abort()` cancels the AbortController, cancels all TTS contexts (main + interim), resets state to idle.

---

## Socket.io Events

### Client → Server

| Event | Payload | Purpose |
|-------|---------|---------|
| `user_message` | `{ text: string }` | User text (from Web Speech STT in Electron) |
| `stop_audio` | — | Barge-in: cancel TTS + supervisor |
| `restore_session` | `{ previousSessionId: string }` | Reload conversation from SQLite KB |

### Server → Client

| Event | Payload | Purpose |
|-------|---------|---------|
| `status` | `{ state: "idle"|"thinking"|"speaking", generating?: boolean }` | Pipeline state |
| `assistant_text` | `{ text: string, done: boolean }` | Streaming/final text |
| `audio_chunk` | `{ data: string }` | Base64-encoded PCM audio |
| `audio_done` | `{}` | TTS finished |
| `interim_text` | `{ text: string }` | Status update during agent work |
| `console_log` | `{ message: string }` | Agent action log (Electron only) |
| `session_restored` | `{ count: number }` | Conversation restored from SQLite KB |
| `error` | `{ message: string }` | Server error |

---

## Socket Handler (`handler.ts`)

Each client connection gets:
- A `VoicePipeline` instance with an `OpenAITTS` provider
- A conversation history array (append-only)
- A user profile loaded from the SQLite knowledge base (async, seed fallback handled)
- An `AbortController` for the current supervisor run

**Normal flow**: Client STT (Web Speech) → `user_message` → emit `status: thinking` → `runSupervisor()` with interim speech callback → push to history → index to SQLite KB → `pipeline.processSupervisorResponse()` → TTS streams audio back

**Barge-in**: `stop_audio` → abort supervisor + TTS → emit `status: idle`

**Test mode** (`TEST=true`): Skips supervisor, plays canned sequences from `test/responses.ts` with console logs and timed delays.

---

## Execution Layers

### Stagehand Browser Automation (`stagehand.ts`)

- **Singleton**: Initialized once at server startup, shared across all connections
- **Browser**: Prefers Google Chrome (with isolated profile in `/tmp/rcy-chrome-profile`), falls back to bundled Chromium
- **Model**: `openai/gpt-4.1` for AI-assisted selectors
- **Headless**: `false` — judges can watch the browser navigate in real-time
- **ExecutionContext** wraps Stagehand with error-safe methods that return `{ success, data/error }` (never throw):
  - `extract(instruction, schema?)` — Pull structured data from page
  - `act(instruction)` — Click, type, scroll via natural language (retries up to 3 times with scroll-and-retry)
  - `observe(instruction?)` — Discover available actions
  - `navigate(url)` — Go to URL, return final URL + title
- **Graceful degradation**: If Stagehand init fails, server runs in text-only mode

### macOS Desktop Control (`computerControl.ts`)

- **JXA** (osascript -l JavaScript): CoreGraphics mouse events (click, move, drag)
- **AppleScript**: System Events keystroke for keyboard input
- **screencapture**: Screen capture + sips resize to API dimensions (max 1280x800)
- **Clipboard optimization**: For text > 100 chars, writes to clipboard and pastes with Cmd+V
- **Display scaling**: API coordinates are scaled proportionally from 1280x800 to actual screen resolution

### SQLite Knowledge Base (`knowledge.ts`)

- **Storage**: Single-file SQLite DB (default `data/kb.sqlite` under server cwd; override with `SQLITE_DB_PATH`)
- **Search**: Tokenized keyword `LIKE` over URL/title/content (pages), URL/title/name/store/price (products), and conversation text — no cloud, no embeddings
- **Tables**: `kb_profiles`, `kb_page_visits`, `kb_products`, `kb_conversations` (created on first run)
- **Auto-indexing**: Commerce and General agents index every page visit and product extraction (fire-and-forget)
- **Memory context**: `fetchMemoryContext(query, sessionId)` aggregates matches from pages, products, and conversations into a string injected into agent prompts
- **Session restore**: `restoreConversation(sessionId)` reloads conversation history from SQLite on reconnect
- **Graceful degradation**: If the DB cannot be opened, `initKnowledgeBase()` returns `null` and the server runs without KB tools

---

## Client Layer

### Electron Desktop Overlay (`electron/`)

Primary (and only bundled) UI: floating transparent voice terminal.

- **Framework**: Electron 33, Vite, React 19, Tailwind (flat panel UI, no glass shader)
- **Hooks**: `useSocket`, `useWebSpeechSTT` (Chromium `SpeechRecognition`), `useAudioPlayer`
- **Window**: 740x390px, always-on-top, frameless, transparent
- **Hotkey**: `Cmd+Shift+V` toggles visibility + overlay mode
- **Tray**: System tray menu with Show/Hide, Toggle Overlay, Quit
- **Server auto-spawn**: `main.ts` detects existing server or launches as child process; SIGTERM → SIGKILL after 3s on exit
- **Accessibility**: Checks macOS accessibility permission on launch
- **IPC bridge**: `toggleOverlay`, `setClickThrough`, `onServerStatus`

> Same **not-in-repo** scope as the architecture caption above; Agentverse notes: `docs/agentverse.md`.

---

## Data Flow (Voice Command Lifecycle)

```
1. User speaks into mic (Web Speech API + `getUserMedia` for level / optional waveform)
2. Chromium transcribes locally → interim text in the overlay; finalized phrases trigger `user_message` to the server
3. (Combined with step 2) Each finalized utterance is sent as `user_message` text only (no raw audio to the server)
4. Client shows interim transcript from Web Speech until final; `user_message` fires on each finalized segment the app treats as a turn
5. Server handler:
   a. Pushes to conversation history
   b. Indexes user turn to SQLite KB (fire-and-forget)
   c. Aborts any previous supervisor run
   d. Emits status: thinking
   e. Calls runSupervisor() with interimSpeech callback
6. Supervisor:
   a. classify node: gpt-4.1-mini classifies intent (parallel with KB memory fetch)
   b. Routes to agent (commerce/coding/desktop/documentation/general)
   c. Agent runs ReAct loop with tools, emitting interim speech during tool execution
   d. recheck node: if compound task, routes to second agent
   e. formatResponse: strips markdown for TTS
7. Handler receives responseText:
   a. Pushes to conversation history
   b. Indexes assistant turn to SQLite KB
   c. Calls pipeline.processSupervisorResponse(text)
8. Pipeline:
   a. Emits status: speaking
   b. Splits text into sentences
   c. Streams each sentence through OpenAI TTS
   d. TTS callback emits audio_chunk events to client
   e. On completion: emits audio_done, status: idle
9. Client:
   a. useAudioPlayer decodes base64 PCM → Float32 → AudioBufferSourceNode chain
   b. Plays audio with jitter buffer
   c. If user speaks during playback: stop audio, emit stop_audio (barge-in)
```

---

## Environment Variables

**When keys are missing:** see **[docs/FALLBACKS.md](docs/FALLBACKS.md)** for what still runs (Stagehand, `web_search`, KB, desktop, voice).

```
# Required
OPENAI_API_KEY=...              # GPT-4.1 (agents + classifier), Stagehand; OpenAI TTS if ElevenLabs off
ANTHROPIC_API_KEY=...           # Claude Sonnet (desktop + documentation agents)

# Text-to-speech (socket voice output)
ELEVENLABS_API_KEY=...         # If set → ElevenLabs TTS (pcm 24kHz); else OpenAI TTS
ELEVENLABS_VOICE_ID=...        # Voice ID (default: Rachel 21m00Tcm4TlvDq8ikWAM)
ELEVENLABS_MODEL_ID=...       # e.g. eleven_multilingual_v2, eleven_turbo_v2_5
TTS_PROVIDER=openai            # Optional: force OpenAI TTS even when ElevenLabs key exists

# Audio (optional extras)
CARTESIA_API_KEY=...            # Cartesia module exists; not wired in socket handler by default
DEEPGRAM_API_KEY=...            # Deepgram SDK present; not used for default Electron STT path

# Search
PERPLEXITY_API_KEY=...          # Perplexity Sonar web search (optional, disables web_search tool if missing)

# Knowledge Base (local SQLite)
# SQLITE_DB_PATH=...             # Optional; default <server cwd>/data/kb.sqlite

# Server
PORT=3001                       # Server port (default: 3001)
TEST=true                       # Test mode: skip Stagehand/KB, serve canned responses
WORKSPACE_PATH=...              # Coding agent workspace root (default: cwd)
```

---

## Dependencies

### Server

| Package | Purpose |
|---------|---------|
| `express` 5.2 | HTTP server |
| `socket.io` 4.8 | Bi-directional real-time communication |
| `@langchain/langgraph` 0.2 | StateGraph supervisor orchestration |
| `@langchain/openai` 0.5 | GPT-4.1 for agents + classification |
| `@langchain/core` 0.3 | LangChain tools, messages |
| `@browserbasehq/stagehand` 3.0 | AI-assisted browser automation |
| `@anthropic-ai/sdk` 0.74 | Anthropic CUA for desktop/documentation agents |
| `@deepgram/sdk` 3.9 | Deepgram STT |
| `openai` 6.22 | OpenAI TTS + LLM APIs |
| `better-sqlite3` 11.x | Local SQLite knowledge base |
| `@google/genai` 1.41 | Gemini provider (optional) |
| `ws` 8.19 | Raw WebSocket for Cartesia TTS |
| `zod` 4.3 | Schema validation for tools |

### Electron

| Package | Purpose |
|---------|---------|
| `electron` 33.2 | Desktop app framework |
| `lucide-react` 0.564 | Icons (mic, etc.) |
| `vite` 6.0 | Build tool |
| `tailwindcss` 3.4 | Styling |

---

## Running the Project

### All-in-one (from repo root `TSA Project/`)

```bash
npm install                 # root: concurrently + wait-on
npm run install:all         # install server/ and electron/
cp server/.env.example server/.env   # then edit keys (see Environment Variables)
npm run dev                 # server on :3001, then Electron when port is open
```

`npm run dev:test` — same, but server runs with **`TEST=true`** (canned sequences). **`OPENAI_API_KEY`** is still required for TTS/STT on the socket path.

Electron waits up to **~10s** for `/health` before spawning its own server child, so this avoids duplicate servers when both processes start together. To **never** spawn from Electron: set **`NEXAOS_SKIP_SERVER_SPAWN=1`** and start `server` yourself first.

### Server

```bash
cd server
npm install
# Create .env from .env.example (see Environment Variables above)
npm run dev         # Development (tsx watch)
npm run dev:test    # Test mode (canned responses, no Stagehand/KB)
npm run typecheck   # tsc --noEmit
```

### Electron Overlay

```bash
cd electron
npm install
npm run dev         # Starts Vite + Electron with hot reload (builds main process first)
```

If your terminal inherits `ELECTRON_RUN_AS_NODE=1` (e.g. from an Electron-based IDE), the scripts already clear it for `electron` and `start`. From a plain shell you can also run: `ELECTRON_RUN_AS_NODE= npm run dev`.

### Agentverse (archived)

See `docs/agentverse.md` for protocols, agent addresses, and how to re-add Python sources later.

---

## Key Type Definitions (`types/index.ts`)

```typescript
type AgentCategory = "commerce" | "coding" | "general" | "desktop" | "documentation";

interface ConversationTurn {
  role: "user" | "assistant";
  text: string;
  timestamp?: number;
}

interface ClassificationResult {
  category: AgentCategory;
  secondaryCategory?: AgentCategory | null;
  primaryTask?: string | null;
  secondaryTask?: string | null;
  subIntent: string;
  secondarySubIntent?: string | null;
  entities: Record<string, unknown>;
}

interface ExecutionContext {
  extract: (instruction: string, schema?: ZodTypeAny) => Promise<ExtractResult>;
  act: (instruction: string) => Promise<ActResult>;
  observe: (instruction?: string) => Promise<ObserveResult>;
  navigate: (url: string) => Promise<NavigateResult>;
}

interface KnowledgeBase {
  getProfile(sessionId: string): Promise<UserProfile | null>;
  indexPageVisit(data: PageVisit): Promise<void>;
  indexProductViewed(data: ProductViewed): Promise<void>;
  searchBrowsingHistory(query: string, sessionId?: string, limit?: number): Promise<PageVisit[]>;
  searchProductsViewed(query: string, sessionId?: string, limit?: number): Promise<ProductViewed[]>;
  fetchMemoryContext(query: string, sessionId?: string): Promise<string>;
  indexConversation(entry: ConversationEntry): Promise<void>;
  restoreConversation(sessionId: string, limit?: number): Promise<ConversationEntry[]>;
  isAvailable(): boolean;
}
```

---

## Design Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Classifier model | `gpt-4.1-mini` | Fast intent routing (sub-200ms), cheap. Agents use full `gpt-4.1` for reasoning. |
| Agent model (browser/coding) | `gpt-4.1` via LangChain | Strong tool-calling for ReAct loops |
| Agent model (desktop/docs) | `claude-sonnet-4-5` via Anthropic SDK | Computer Use beta API requires Anthropic SDK directly |
| Browser automation | Stagehand (visible, local Chrome) | AI-assisted selectors, judges see navigation in real-time |
| Desktop control | Anthropic CUA + native JXA/AppleScript | No Python sidecar, no GPU, same Anthropic API key as agents |
| Voice input | Chromium Web Speech API in Electron (native shell STT) | No server STT relay; OpenAI used for LLM/TTS |
| Voice output | OpenAI TTS (primary), Cartesia Sonic (secondary) | Sub-100ms streaming, natural prosody |
| Realtime comms | Socket.io | Bi-directional, supports barge-in, room-based state |
| Orchestration | LangGraph StateGraph | Conditional edges, compound task chaining, scales to N agents |
| Knowledge/Memory | SQLite (`knowledge.ts`) | Local file DB; keyword search over indexed visits/products/chat |
| Electron overlay | Flat React panel | Simple 700×350 UI; always-on-top, click-through where enabled |

---

## macOS Permissions Required

| Permission | Settings Path | Needed For |
|------------|---------------|------------|
| Accessibility | System Settings → Privacy → Accessibility | Desktop/Documentation agents (mouse/keyboard control) |
| Screen Recording | System Settings → Privacy → Screen Recording | Desktop/Documentation agents (screenshots) |
| Microphone | System Settings → Privacy → Microphone | Voice input |

Grant permissions to Terminal, VS Code, or whichever app runs the server.
