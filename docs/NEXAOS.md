# NexaOS

### RCY Voice Agent Platform

**NexaOS** is the user-facing product name for a **voice-first accessible browser and desktop agent** aimed at blind and visually impaired users—and anyone who benefits from **intent-driven** interaction instead of visually scanning UIs or memorizing shortcuts.

---

## Related documentation

| Doc | Purpose |
|-----|---------|
| [PROJECT.md](../PROJECT.md) | Technical architecture, socket protocol, env vars, dependencies |
| [WEB_NAVIGATION.md](./WEB_NAVIGATION.md) | Deep dive: how web browsing and automation work in code |
| [FALLBACKS.md](./FALLBACKS.md) | Optional APIs off: Perplexity, SQLite KB, Stagehand, Anthropic — what still works |
| [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md) | Phased work plan (steps 1–30) |
| [docs/README.md](./README.md) | Index of all `docs/` files |
| [visionimplementationplan.md](../visionimplementationplan.md) | Extended design history and accessibility rationale |
| [agentverse.md](./agentverse.md) | Archived multi-agent network (Fetch.ai) notes |
| [figures/](./figures/) | Reference UI screenshots (example interactions below) |

---

## Reference example interactions (UI mock)

The following screenshots are **canonical examples** of how the voice overlay should feel: glass card, purple gradient, **status dot**, bottom **mic/stop** control, and **interleaved “glass box” logs** (italic system lines) next to normal chat bubbles. Early mocks use the header **“VisionOS”**; shipping branding is **NexaOS**—treat the label in images as the same shell.

### A — Desktop agent (LangGraph → computer tools)

![Desktop example: supervisor delegates to desktop agent; computer tool sends Command+W; follow-up opens VS Code](./figures/example-ui-desktop-langgraph.png)

| Step | What it shows |
|------|----------------|
| User intent | “Close out of this” → routed with `context_window` / task payload. |
| Tool | **Desktop agent** calls **computer tool** with `{"action":"key","text":"command+w"}` (macOS close window). |
| Reply | Assistant confirms (“Done! What else…”) then user asks to open **Visual Studio Code**. |
| Orchestration | **LangGraph supervisor** calls **desktop agent** with `current_task` like *Open Visual Studio Code on the user's machine* and the same style `context_window` / `elastic_hits` fields. |

**Doc implication:** compound desktop tasks are supervisor-scoped; computer tools express **keys** and app launch style actions; optional **local KB** context may appear as `elastic_hits` when memory is wired (here empty; legacy field name).

### B — Commerce agent (memory → Perplexity → safe guidance)

![Commerce example: local KB for allergies, then Perplexity Sonar for contraindications, then personalized assistant reply](./figures/example-ui-commerce-memory-perplexity.png)

| Step | What it shows |
|------|----------------|
| Routing | **LangGraph supervisor** calls **commerce agent** with `current_task` (e.g. find safe medicine for food poisoning) and multi-turn `context_window`. |
| Memory | **Commerce agent** queries the **local knowledge base** (SQLite): e.g. *“What medical allergies do I have?”* |
| Web | **Perplexity Sonar** tool: e.g. *“Food poisoning medicine to avoid if allergic to Aspirin.”* |
| UX | Assistant speaks a **personalized** safety line (avoid Pepto-Bismol / salicylate-related OTC when aspirin-allergic) before continuing toward purchase flows. |

**Doc implication:** commerce path combines **private KB (SQLite)** with **grounded web search (Perplexity)** before **Stagehand**-driven site work when automation is available. Details: [WEB_NAVIGATION.md](./WEB_NAVIGATION.md).

---

## Elevator pitch

Users speak naturally; the system listens (STT), **classifies intent**, routes to **specialized agents**, and responds with **streaming speech** (TTS). The goal is to behave more like a **human assistant** than a linear screen reader: understand what you want, **act** on the web and desktop, and keep **context** across turns.

## Problem / opportunity

Traditional accessibility paths often **serialize** the interface (read everything in order) and lean on **rigid shortcuts**. That imposes high **cognitive load**. NexaOS shifts the model toward **“what do you want done?”** — then uses automation and summarization so the user is not forced to traverse every control.

---

## What users can do

- **Shop and browse** — search, compare, cart-oriented flows (when browser automation is enabled).
- **Control desktop apps** — e.g. VS Code, Spotify, system UI (macOS + Anthropic Computer Use path).
- **Code with voice** — file edits, shell commands, explanations (coding agent).
- **Notes and documentation** — Apple Notes–oriented flows (documentation agent).
- **Multi-step workflows** — supervisor can chain **compound tasks** (e.g. open an app, then write code).

## Core features

- **Natural voice** — Speech-to-text (OpenAI Realtime and/or Deepgram when configured); text-to-speech streaming (**ElevenLabs** when `ELEVENLABS_API_KEY` is set, otherwise **OpenAI**; Cartesia module exists but is not the default path).
- **Barge-in** — User can interrupt TTS by speaking; pipeline aborts.
- **Multi-turn context** — Conversation history and optional **local SQLite** knowledge base (keyword search; no external vector DB).
- **Multi-agent routing** — LangGraph supervisor → Commerce, Coding, Desktop, Documentation, General.
- **Web + desktop** — Stagehand (visible browser) + macOS native control (JXA / AppleScript) + CUA where applicable.
- **Graceful degradation** — Missing API keys or failed init → text-only or reduced tooling; see [FALLBACKS.md](./FALLBACKS.md) and [PROJECT.md](../PROJECT.md).

---

## Architecture overview

> **Repository scope:** This tree ships **`server/`** (Node orchestrator) + **`electron/`** (voice overlay) only. A Next.js web client and separate audio visualizer were removed from the reference repo; they may be reintroduced later.

```mermaid
flowchart LR
  subgraph client [Client]
    E[Electron overlay]
  end
  subgraph server [Server]
    X[Express + Socket.io]
    V[VoicePipeline STT TTS]
    S[LangGraph Supervisor]
  end
  subgraph agents [Agents]
    C1[Commerce]
    C2[Coding]
    C3[Desktop]
    C4[Documentation]
    C5[General]
  end
  E <-->|Socket.io| X
  X --> V
  X --> S
  S --> C1
  S --> C2
  S --> C3
  S --> C4
  S --> C5
```

---

## Multi-agent system

**Supervisor flow (high level):**

`START → classify → run primary agent → recheck → (optional second agent for compound tasks) → format response → END`

Classifier uses **`gpt-4.1-mini`** (JSON classification: category, optional secondary category, scoped tasks).

| Agent | Role |
|-------|------|
| **Commerce** | Shopping: search, compare, cart-oriented flows; browser + Perplexity + KB tools when available |
| **Coding** | Workspace file I/O, shell, explanations |
| **Desktop** | macOS control via Anthropic Computer Use + native automation |
| **Documentation** | Note-taking (e.g. Apple Notes) via system control |
| **General** | Broad web tasks, summarization, forms; browser + search + KB when available |

---

## Web navigation (summary)

The stack uses **two complementary paths**:

1. **`web_search` (Perplexity Sonar)** — Grounded answers **without** driving the DOM. Good for prices, comparisons, news.
2. **Stagehand (visible Chrome/Chromium)** — Real **navigate / click / type / extract** on live pages for site-specific workflows.

Users see **two UIs**: the **NexaOS Electron overlay** (voice) and a **separate browser window** for web content—not a WebView inside the glass card.

**Details:** [WEB_NAVIGATION.md](./WEB_NAVIGATION.md)

---

## Tooling (summary)

| Area | Mechanism |
|------|-----------|
| Web Q&A | Perplexity Sonar (`web_search`) |
| Browser control | Stagehand → `navigate_to_url`, `click_element`, `extract_data` |
| Memory | Local SQLite KB (keyword search) |
| Coding | File read/write, shell, path in workspace |

All tool surfaces are designed to **return structured errors** rather than crashing the server when something fails.

---

## Voice pipeline (summary)

States align roughly with: **idle → thinking → speaking → idle** (plus **listening** on the client when the mic is on).

- Streaming TTS with sentence-level chunking  
- Interim spoken updates during long agent runs  
- Barge-in stops TTS and aborts in-flight supervisor work  

**Full event flow:** [PROJECT.md](../PROJECT.md) (Data flow section).

---

## Memory (summary)

The server indexes **conversation**, **browsing/product** context, and **user profile** data into a **local SQLite** file and retrieves matches with **tokenized keyword** search (`LIKE`). That context is injected into agent prompts so users can ask things like “what did I look at yesterday?” or “find that cheaper option.” If the DB cannot be opened, the knowledge base is skipped and agents run without retrieved memory.

---

## Desktop stack (summary)

- **JXA / AppleScript** — Mouse, keyboard, app activation, screenshots (see `server/src/lib/computerControl.ts`).
- **Anthropic Computer Use** — Desktop and documentation agents use the beta API for screenshot-driven reasoning and actions.

---

## Client experience (shipping)

The **Electron** app is a **frameless, always-on-top** overlay with:

- Global hotkey (e.g. **Cmd+Shift+V**) to show/hide  
- Tray menu  
- Optional server auto-spawn  
- Glass-style UI (see **IMPLEMENTATION_PLAN.md** for planned visual polish)

**macOS:** Accessibility permission may be required for desktop automation.

---

## Design principles

1. **Intent over interface** — Prioritize what the user wants, not every pixel on screen.  
2. **Conversation over commands** — Refine requests in natural language.  
3. **Context over statelessness** — Build on prior turns and memory when enabled.  
4. **Action over description** — Agents should **do** tasks, not only describe the UI.

---

## Challenges addressed

- **Routing accuracy** — Dedicated classification step + clear agent boundaries.  
- **Multi-turn context** — History + optional ES-backed memory.  
- **Voice latency** — Streaming STT/TTS and parallel work where possible.

---

## Capabilities demonstrated (when fully configured)

- Multi-step autonomous flows  
- Cross-agent compound tasks  
- Real-time voice refinement  
- Browser automation via visible Chrome + desktop control on macOS  

---

## Future directions (roadmap — not all implemented)

- Deeper OS-layer integration  
- Hardware outputs (e.g. braille)  
- Long-term personalization  
- Co-design with visually impaired users  
- Professional / technical workflow templates  
- Headless or remote browser options; stricter confirmation before checkout/login  

---

## UI direction (reference)

Target aesthetic: **frosted glass** card, **indigo/purple** atmosphere, **NexaOS** wordmark, centered greeting, status dot, **mic glow** when listening—aligned with the **reference example interactions** above. Track tasks in [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md).
