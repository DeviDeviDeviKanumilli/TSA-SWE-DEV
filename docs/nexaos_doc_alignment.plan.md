---
name: NexaOS docs + UI
overview: Phased, micro-step execution—documentation foundation (NEXAOS.md, PROJECT.md, README), then UI tokens and glass shell, then branding polish and verification. Each step is sized for a single Claude Code turn or small PR.
todos:
  - id: s01-docs-figures-dir
    content: "Create empty TSA Project/docs/figures/ (add .gitkeep) for screenshots"
    status: pending
  - id: s02-docs-screenshot-optional
    content: "Optional copy Amazon/Chrome reference PNG into docs/figures/stagehand-amazon-chrome.png"
    status: pending
  - id: s03-nexaos-file-skeleton
    content: "Create docs/NEXAOS.md with H1 NexaOS + subtitle + Related docs links only"
    status: pending
  - id: s04-nexaos-pitch-problem
    content: "NEXAOS.md — add Elevator pitch + Problem/opportunity paragraphs"
    status: pending
  - id: s05-nexaos-users-features
    content: "NEXAOS.md — What users can do + Core features bullet lists"
    status: pending
  - id: s06-nexaos-mermaid-arch
    content: "NEXAOS.md — Mermaid architecture (Electron→Server→Supervisor→agents) + Electron-only note"
    status: pending
  - id: s07-nexaos-agents-table
    content: "NEXAOS.md — Supervisor one-liner flow + five-agent table"
    status: pending
  - id: s08-nexaos-web-two-paths
    content: "NEXAOS.md — Web nav Perplexity vs Stagehand + mermaid from plan Part E.1"
    status: pending
  - id: s09-nexaos-web-runtime
    content: "NEXAOS.md — Stagehand runtime bullets (Chrome visible profile model)"
    status: pending
  - id: s10-nexaos-web-dual-ui
    content: "NEXAOS.md — Dual UI paragraph + busy retail pages + optional figure link"
    status: pending
  - id: s11-nexaos-tools-table
    content: "NEXAOS.md — navigate/click/extract tools summary + degradation paragraph"
    status: pending
  - id: s12-nexaos-voice-memory-desktop
    content: "NEXAOS.md — Voice pipeline + Memory + Desktop stacks short sections + PROJECT.md link"
    status: pending
  - id: s13-nexaos-principles-challenges-future
    content: "NEXAOS.md — Design principles + Challenges + Capabilities + Future directions"
    status: pending
  - id: s14-project-title-intro
    content: "PROJECT.md — dual branding title + product-intent blurb + link NEXAOS.md"
    status: pending
  - id: s15-project-arch-caption
    content: "PROJECT.md — caption under ASCII arch Electron-only + Not in repo bullets"
    status: pending
  - id: s16-project-web-subsection
    content: "PROJECT.md — new Web navigation Stagehand subsection file pointers + dual UI one line"
    status: pending
  - id: s17-readme-nexaos
    content: "README.md — NexaOS-first title + intro + doc table row NEXAOS.md + Chrome visibility line"
    status: pending
  - id: s18-vision-pointer
    content: "visionimplementationplan.md — pointer line to docs/NEXAOS.md after repo-trim note"
    status: pending
  - id: s19-grep-docs-consistency
    content: "Grep TSA Project *.md for stale VisionOS/RCY-only titles; fix if needed"
    status: pending
  - id: s20-ui-css-root-vars
    content: "electron/index.css — :root CSS variables (colors radius blur border)"
    status: pending
  - id: s21-ui-app-gradient
    content: "electron/App.tsx — full-area gradient + subtle wave/pseudo layer behind glass"
    status: pending
  - id: s22-ui-app-glass-border
    content: "electron/App.tsx — tint + 1px border ring; tune LiquidGlass props"
    status: pending
  - id: s23-ui-voice-wordmark
    content: "VoiceAgent.tsx — wordmark NexaOS + apply CSS variables to title styles"
    status: pending
  - id: s24-ui-voice-greeting-typography
    content: "VoiceAgent.tsx — greeting type scale letter-spacing; optional DISPLAY_NAME constant"
    status: pending
  - id: s25-ui-voice-bubbles-error
    content: "VoiceAgent.tsx — transcript bubble contrast + softer error banner"
    status: pending
  - id: s26-ui-mic-status
    content: "MicButton.tsx + StatusIndicator.tsx — glow/ring align reference mock"
    status: pending
  - id: s27-electron-package-brand
    content: "electron/package.json — productName description → NexaOS"
    status: pending
  - id: s28-electron-main-strings
    content: "electron/main.ts — tray tooltip + accessibility dialog strings → NexaOS"
    status: pending
  - id: s29-verify-build
    content: "Run electron build:main + vite build; fix any TS/CSS errors"
    status: pending
  - id: s30-verify-macos-manual
    content: "Manual macOS — overlay drag mic socket states + ELECTRON_RUN_AS_NODE smoke"
    status: pending
isProject: false
---

# NexaOS / RCY — finalized phased plan (Claude Code–friendly)

## How to run this with Claude Code

- **One micro-step ≈ one task**: implement, save, run a quick check (`npm run build:main` in `electron/`, `vite build` if you touched renderer).
- **Order matters**: complete **Phase 1** before **Phase 2**; within a phase, follow step numbers.
- **Commit often**: e.g. `docs(nexaos): add web navigation section` after each logical chunk.
- **Do not skip verification**: Phase 4 ends with build + manual smoke on macOS if available.
- **Out of scope here**: Next.js/visualizer restore; Stagehand timeout/code changes; commerce prompt rewrites (list as follow-up issue after docs ship).

The **YAML `todos` above** map 1:1 to steps **1–30** below (same IDs: `s01`…`s30`).

---

## Goals (unchanged)

1. **Docs**: NexaOS / RCY narrative + honest **web navigation** story (Perplexity vs visible Chrome / Stagehand) + dual UI.
2. **UI**: Glass reference mock, **NexaOS** wordmark, atmosphere + mic/status polish.

---

## Phase 1 — Documentation foundation (steps 1–3)

**Purpose:** Repo ready to hold visuals and the canonical product doc without writing full prose yet.

| Step | Action | Done when |
|------|--------|-----------|
| **1** | Create `TSA Project/docs/figures/` with `.gitkeep` | Folder exists, git tracks it |
| **2** | *(Optional)* Copy Amazon/Chrome screenshot into `docs/figures/stagehand-amazon-chrome.png` | File exists OR skip with comment in NEXAOS |
| **3** | Create `docs/NEXAOS.md` with only: `# NexaOS`, subtitle line (*RCY Voice Agent Platform*), horizontal rule, **Related docs** links to `PROJECT.md`, `visionimplementationplan.md`, `docs/agentverse.md` | File opens clean, no empty file |

---

## Phase 2 — NEXAOS.md body, section by section (steps 4–13)

**Purpose:** Stakeholder-readable spec; each step adds one logical block (easy to review in diff).

| Step | Action | Done when |
|------|--------|-----------|
| **4** | Add **Elevator pitch** (short) + **Problem / opportunity** (SR / cognitive load) | Two subsections under top matter |
| **5** | Add **What users can do** (bullets) + **Core features** (bullets: voice, agents, browser, desktop, memory) | Matches product vision, no false claims |
| **6** | Add **Architecture overview** with mermaid `flowchart` or `flowchart LR`: Electron → Express/Socket.io → Supervisor → agents; footnote **This repo ships server + Electron only** | Renders on GitHub / common MD viewers |
| **7** | Add **Multi-agent system**: one-line supervisor flow + table of 5 agents (name, one-line role) | Aligns with `PROJECT.md` agent names |
| **8** | Add **Web navigation — information vs control**: mermaid from plan (User→ReAct→Perplexity/Stagehand); short intro paragraph | Explains two paths |
| **9** | Add **Stagehand runtime**: visible Chrome, macOS path, tmp profile, `gpt-4.1`, `OPENAI_API_KEY`, init failure → no browser | Points to `server/src/lib/stagehand.ts` |
| **10** | Add **What users see**: dual UI (overlay + Chrome); busy e-commerce example (popovers, duplicate CTAs, carousels); link `docs/figures/…` if present | Reader expects second window |
| **11** | Add **Browser tools** table: `navigate_to_url`, `click_element`, `extract_data` + scroll/retry note; **Degradation** (no context → text-only; Perplexity optional) | Points to `server/src/agents/tools.ts` |
| **12** | Add short **Voice pipeline**, **Memory**, **Desktop** sections + “Details: see PROJECT.md” | Links only, avoid duplicating whole PROJECT |
| **13** | Add **Client experience** (Electron overlay), **Design principles** (4), **Challenges addressed**, **Capabilities demonstrated**, **Future directions** | Future = explicit roadmap |

---

## Phase 3 — Cross-link and engineer-facing depth (steps 14–19)

**Purpose:** Single source of truth (NEXAOS) wired into the rest; engineers get Stagehand summary in PROJECT.

| Step | Action | Done when |
|------|--------|-----------|
| **14** | `PROJECT.md`: title (NexaOS + RCY), opening **product intent** 2–4 sentences, link `docs/NEXAOS.md` | Intro reads well |
| **15** | `PROJECT.md`: caption under architecture diagram *Client in repo: Electron only*; **Not in repository** bullets (Next.js, visualizer) if still accurate | No confusion about scope |
| **16** | `PROJECT.md`: new subsection **Web navigation (Stagehand)** — bullets: tools, Chrome visible, degradation, link `stagehand.ts` + `tools.ts` + NEXAOS | Devs find behavior without reading agents |
| **17** | `README.md`: NexaOS-first title; paragraph; doc table including `docs/NEXAOS.md`; one line on visible Chrome for web automation | Quick start unchanged |
| **18** | `visionimplementationplan.md`: after repo-trim note, add line *See docs/NEXAOS.md for consolidated product overview* | One line |
| **19** | Grep `TSA Project/**/*.md` (exclude node_modules) for `VisionOS`, inconsistent titles; fix | Consistent NexaOS/RCY story |

---

## Phase 4 — UI foundation: tokens and shell (steps 20–22)

**Purpose:** Visual system before touching every component.

| Step | Action | Done when |
|------|--------|-----------|
| **20** | `electron/src/index.css`: `:root { }` variables — e.g. `--nexa-bg-1`, `--nexa-bg-2`, `--nexa-glass-tint`, `--nexa-border`, `--nexa-radius`, `--nexa-blur`, `--nexa-glow-mic` | Components can reference vars |
| **21** | `App.tsx`: bottom layer = full-area CSS gradient (+ optional subtle bottom “wave” via extra div or pseudo); keep transparent root if needed for Electron | Matches indigo/purple mood |
| **22** | `App.tsx`: middle layers — adjust `LiquidGlass` props; overlay tint toward blue/purple; add **1px** light border / ring on 700×350 card | Reads as frosted card |

---

## Phase 5 — UI content layer (steps 23–26)

**Purpose:** NexaOS branding and reference mock details in the voice UI.

| Step | Action | Done when |
|------|--------|-----------|
| **23** | `VoiceAgent.tsx`: replace wordmark with **NexaOS**; use CSS variables for color/size | Matches mock top-left |
| **24** | `VoiceAgent.tsx`: greeting typography (size, weight, letter-spacing); optional `const DISPLAY_NAME = '…'` at top for “Hello, …” | Easy to personalize later |
| **25** | `VoiceAgent.tsx`: chat bubbles + streaming cursor contrast on new glass; error strip lower-contrast or smaller | Calmer errors |
| **26** | `MicButton.tsx` / `StatusIndicator.tsx` (or inline in VoiceAgent if unused): listening **red/pink glow**, idle ring like mock | States distinct |

---

## Phase 6 — Electron chrome + verification (steps 27–30)

**Purpose:** OS-visible branding and regression check.

| Step | Action | Done when |
|------|--------|-----------|
| **27** | `electron/package.json`: `build.productName`, `description` → NexaOS | Builder shows right name |
| **28** | `electron/src/main.ts`: tray tooltip, accessibility dialog title/body → NexaOS | No “RCY Voice Agent” left if undesired |
| **29** | Terminal: `cd electron && npm run build:main && npx vite build` | No errors |
| **30** | Manual: `npm run dev` (with `ELECTRON_RUN_AS_NODE=` if needed); drag region, mic, connection dot, hotkey | Smoke OK |

---

## Reference sections (keep in plan; implement into NEXAOS/PROJECT as above)

### Part E technical summary (web navigation)

- **Perplexity** `web_search`: no DOM; grounded Q&A.
- **Stagehand**: local visible Chrome/Chromium; `navigate` / observe+act / extract; scroll-retry on `act`.
- **Degradation**: no `executionContext` → no browser tools.
- **Dual UI**: NexaOS overlay ≠ web page window.

### Part B UI summary (mock)

- Glass, thin border, purple/navy atmosphere, NexaOS wordmark, centered greeting, status dot, mic glow when listening.

---

## Part C — Non-goals (this execution track)

- Restore Next.js client or visualizer in-repo.
- Change Stagehand timeouts, headless mode, or agent system prompts (track as **follow-up issues**).
- App Store / notarization.

---

## After step 30 — optional “great project” follow-ups (not in YAML todos)

Track as separate issues or a v2 plan:

1. **Agent prompts**: Commerce/General — disambiguate duplicate CTAs; observe after menu open; confirm before sign-in/checkout.
2. **User profile**: pipe `DISPLAY_NAME` from server/KB into greeting.
3. **Theming**: light mode or high-contrast accessibility theme using same CSS variables.
4. **E2E**: Playwright or manual script checklist for voice + Stagehand happy path.
5. **CONTRIBUTING.md**: how to run server + electron, env vars, macOS permissions.

---

## Success criteria (final)

| Area | Done when |
|------|-----------|
| NEXAOS.md | All Phase 2 content present; web + dual UI + degradation covered |
| PROJECT.md | Intro + web subsection + scope captions |
| README + vision | Linked and NexaOS-first |
| UI | Tokens → shell → VoiceAgent → mic/status → Electron strings |
| Verify | Step 29–30 green |

---

## Dependency graph (mermaid)

```mermaid
flowchart TD
  P1[Phase1 figures + NEXAOS skeleton]
  P2[Phase2 NEXAOS sections 4-13]
  P3[Phase3 PROJECT README vision grep]
  P4[Phase4 CSS + App shell]
  P5[Phase5 VoiceAgent Mic Status]
  P6[Phase6 Electron chrome + verify]
  P1 --> P2
  P2 --> P3
  P3 --> P4
  P4 --> P5
  P5 --> P6
```

Phases 3 and 4 could overlap in parallel **only if** two agents coordinate; serial is safer for merge conflicts.
