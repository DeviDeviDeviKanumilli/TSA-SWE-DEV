---
# Optional YAML: work-item checklist (status not auto-synced; tick manually or in your tracker)
name: NexaOS docs + UI
overview: Phased, micro-step execution—documentation foundation (NEXAOS.md, PROJECT.md, README), then UI tokens and glass shell, then branding polish and verification. Each step is sized for a single Claude Code turn or small PR.
---

# NexaOS / RCY — implementation plan (phased, Claude Code–friendly)

> **Location in repo:** `docs/IMPLEMENTATION_PLAN.md` — part of the project file tree.  
> **Doc index:** [docs/README.md](./README.md) lists all markdown under `docs/`.  
> **Product spec:** [NEXAOS.md](./NEXAOS.md) (overview) and [WEB_NAVIGATION.md](./WEB_NAVIGATION.md) (browser stack) are now in-repo — keep them in sync when behavior changes.  
> **Full rollup (planning + gotchas):** [COMPLETE_REFERENCE.md](./COMPLETE_REFERENCE.md).  
> **Optional APIs / degradation:** [FALLBACKS.md](./FALLBACKS.md).  
> **Checklist:** Steps **1–30** below; optional YAML block above is for tooling that reads frontmatter.

## How to run this with Claude Code

- **One micro-step ≈ one task**: implement, save, run a quick check (`npm run build:main` in `electron/`, `vite build` if you touched renderer).
- **Order matters**: complete **Phase 1** before **Phase 2**; within a phase, follow step numbers.
- **Commit often**: e.g. `docs(nexaos): add web navigation section` after each logical chunk.
- **Do not skip verification**: Phase 6 ends with build + manual smoke on macOS if available.
- **Out of scope here**: Next.js/visualizer restore; Stagehand timeout/code changes; commerce prompt rewrites (list as follow-up issue after docs ship).

### Work items (s01–s30)

| ID | Task |
|----|------|
| s01 | Create `docs/figures/` + `.gitkeep` |
| s02 | Optional copy Amazon/Chrome screenshot → `docs/figures/stagehand-amazon-chrome.png` |
| s03 | Create `docs/NEXAOS.md` skeleton (H1, subtitle, Related docs) |
| s04 | NEXAOS: Elevator pitch + Problem/opportunity |
| s05 | NEXAOS: What users can do + Core features |
| s06 | NEXAOS: Mermaid architecture + Electron-only note |
| s07 | NEXAOS: Supervisor flow + five-agent table |
| s08 | NEXAOS: Web nav two paths + mermaid |
| s09 | NEXAOS: Stagehand runtime bullets |
| s10 | NEXAOS: Dual UI + busy retail + optional figure |
| s11 | NEXAOS: Browser tools table + degradation |
| s12 | NEXAOS: Voice + Memory + Desktop + PROJECT link |
| s13 | NEXAOS: Principles + challenges + future |
| s14 | PROJECT.md: title, intent, link NEXAOS |
| s15 | PROJECT.md: arch caption + not-in-repo bullets |
| s16 | PROJECT.md: Web navigation (Stagehand) subsection |
| s17 | README: NexaOS-first + doc table + Chrome line |
| s18 | visionimplementationplan: pointer to NEXAOS |
| s19 | Grep docs for stale branding |
| s20 | `electron/index.css`: CSS variables |
| s21 | `App.tsx`: gradient / wave layer |
| s22 | `App.tsx`: glass tint + border + LiquidGlass tune |
| s23 | `VoiceAgent.tsx`: NexaOS wordmark + vars |
| s24 | `VoiceAgent.tsx`: greeting typography + DISPLAY_NAME |
| s25 | `VoiceAgent.tsx`: bubbles + error styling |
| s26 | MicButton / StatusIndicator: glow |
| s27 | `package.json`: productName / description |
| s28 | `main.ts`: tray + dialog strings |
| s29 | `build:main` + `vite build` |
| s30 | Manual macOS smoke |

---

## Goals

1. **Docs**: NexaOS / RCY narrative + honest **web navigation** story (Perplexity vs visible Chrome / Stagehand) + dual UI.
2. **UI**: Glass reference mock, **NexaOS** wordmark, atmosphere + mic/status polish.

---

## Phase 1 — Documentation foundation (steps 1–3)

**Purpose:** Repo ready to hold visuals and the canonical product doc without writing full prose yet.

| Step | Action | Done when |
|------|--------|-----------|
| **1** | Create `docs/figures/` with `.gitkeep` | Folder exists, git tracks it |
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
| **8** | Add **Web navigation — information vs control**: mermaid (User→ReAct→Perplexity/Stagehand); short intro paragraph | Explains two paths |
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

## Reference — Web navigation (technical summary)

- **Perplexity** `web_search`: no DOM; grounded Q&A.
- **Stagehand**: local visible Chrome/Chromium; `navigate` / observe+act / extract; scroll-retry on `act`.
- **Degradation**: no `executionContext` → no browser tools.
- **Dual UI**: NexaOS overlay ≠ web page window.

## Reference — UI (mock)

- Glass, thin border, purple/navy atmosphere, NexaOS wordmark, centered greeting, status dot, mic glow when listening.

---

## Non-goals (this execution track)

- Restore Next.js client or visualizer in-repo.
- Change Stagehand timeouts, headless mode, or agent system prompts (track as **follow-up issues**).
- App Store / notarization.

---

## After step 30 — optional follow-ups

1. **Agent prompts**: Commerce/General — disambiguate duplicate CTAs; observe after menu open; confirm before sign-in/checkout.
2. **User profile**: pipe `DISPLAY_NAME` from server/KB into greeting.
3. **Theming**: light mode or high-contrast accessibility theme using same CSS variables.
4. **E2E**: Playwright or manual script checklist for voice + Stagehand happy path.
5. **CONTRIBUTING.md**: how to run server + electron, env vars, macOS permissions.

---

## Success criteria

| Area | Done when |
|------|-----------|
| NEXAOS.md | All Phase 2 content present; web + dual UI + degradation covered |
| PROJECT.md | Intro + web subsection + scope captions |
| README + vision | Linked and NexaOS-first |
| UI | Tokens → shell → VoiceAgent → mic/status → Electron strings |
| Verify | Step 29–30 green |

### Implementation status (Cursor)

- **s01–s13, s18, docs extras:** NEXAOS, figures, WEB_NAVIGATION, FALLBACKS, CLAUDE_CODE_INTRO, etc. were already in tree before this pass.
- **s14–s18:** Done in this pass — `PROJECT.md` title/intent, architecture caption + **Web navigation (Stagehand)** subsection, **README** NexaOS-first + Chrome line, `IMPLEMENTATION_PLAN.md` frontmatter typo fixed (`cna---` → `---`).
- **s19:** `VisionOS` remains only where intentional (mock branding note in NEXAOS / COMPLETE_REFERENCE).
- **s20–s29:** Done — `electron/src/index.css` tokens, `App.tsx` atmosphere + card border/tint, `VoiceAgent.tsx` + `MicButton.tsx` (NexaOS wordmark, `DISPLAY_NAME`, bubbles, softer errors, mic glow); `package.json` / `main.ts` already NexaOS.
- **s30:** Manual — run `cd electron && npm run dev` on macOS and confirm drag region, mic, status dot, hotkey.

---

## Dependency graph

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

Phases 3 and 4 could overlap in parallel only if two agents coordinate; serial is safer for merge conflicts.
