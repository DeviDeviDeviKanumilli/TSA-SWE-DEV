# Web navigation — technical reference

How **NexaOS / RCY** obtains information from the web and **controls a real browser**. This document matches the current **`server/`** implementation.

**Companion:** High-level product framing in [NEXAOS.md](./NEXAOS.md). **If Perplexity is off:** [FALLBACKS.md](./FALLBACKS.md). **Architecture detail:** [PROJECT.md](../PROJECT.md).

---

## Two paths: search vs browser control

```mermaid
flowchart LR
  subgraph voice [User voice]
    U[User intent]
  end
  subgraph agents [Commerce or General agent]
    R[ReAct tool loop]
  end
  subgraph paths [Web information]
    P[web_search Perplexity]
    S[Stagehand Chrome]
  end
  U --> R
  R --> P
  R --> S
```

| Path | Code entry | What it does |
|------|------------|--------------|
| **Search / Q&A** | `createSearchTools()` in [`server/src/agents/tools.ts`](../server/src/agents/tools.ts) | `web_search` calls **Perplexity Sonar**. Returns grounded text + citations. **Does not** load pages or click DOM. Tool description steers the model to use this for many factual queries **instead of** “open Google.” |
| **Real browser** | `createBrowserTools(ctx)` in same file | **`navigate_to_url`**, **`click_element`**, **`extract_data`** backed by **Stagehand** + Playwright-style page. Used when the task needs a **specific site**, forms, cart flows, or structured extraction from a live page. |

**Agents that typically use browser tools:** **Commerce** and **General** (when `ExecutionContext` is non-null). Other agents focus on desktop, code, or notes.

### Example interaction (commerce + memory + search)

See **[NEXAOS.md § Reference example interactions](./NEXAOS.md#reference-example-interactions-ui-mock)** — figure **B** shows a full turn: supervisor → commerce agent → **local knowledge base** (user allergies) → **Perplexity Sonar** (contraindications) → spoken safe guidance, before any Amazon / Stagehand steps.

---

## Stagehand runtime

**File:** [`server/src/lib/stagehand.ts`](../server/src/lib/stagehand.ts)

| Topic | Behavior |
|-------|----------|
| **Mode** | `env: "LOCAL"`. Default **visible** window (`headless: false`). Set **`STAGEHAND_HEADLESS=true`** for headless Chrome (e.g. SSH / CI) — navigation still works, no UI. |
| **Browser** | Prefers **Google Chrome** when found (macOS path + common Linux `google-chrome` / `chromium` paths); otherwise **bundled Chromium**. |
| **Profile** | Isolated `userDataDir` under system temp (`rcy-chrome-profile`) so automation does not use the user’s default Chrome profile. |
| **Initial tab** | After `init()`, if CDP reports **no** top-level pages, the server calls **`context.newPage("about:blank")`** so **`navigate_to_url`** always has a tab. `navigate()` also creates a tab on demand if none exist. |
| **Model inside Stagehand** | `openai/gpt-4.1` with **`OPENAI_API_KEY`** — used for Stagehand’s `act` / `extract` / `observe` reasoning. |
| **Init** | `initStagehand()` at server startup in [`server/src/index.ts`](../server/src/index.ts). If **`OPENAI_API_KEY`** is missing or init throws, Stagehand is **not** created. **`TEST=true` skips Stagehand entirely** — no web navigation in test mode. |

---

## ExecutionContext → browser tools

`createExecutionContext()` wraps Stagehand and **never throws**; methods return `{ success, error?, ... }`.

### `navigate_to_url`

- Calls Stagehand `Page.goto` with `waitUntil: "domcontentloaded"` and **`timeoutMs`** from **`STAGEHAND_NAV_TIMEOUT_MS`** (default **30000**, clamped 5s–120s).
- Returns `finalUrl`, `pageTitle`, or error (e.g. timeout).

### `click_element`

- **`observe(instruction)`** then **`act(instruction)`** — natural language, e.g. “Click Add to Cart”, “Type wireless headphones in the search box”.
- Observe primes element discovery before act.

### `extract_data`

- **`extract(instruction, schema?)`** — structured data from the current page per agent instructions.

### Retry behavior on `act`

Up to **3 attempts**. On failure, scrolls **~400px** down, waits **500ms**, retries — helps long pages and lazy-loaded content.

---

## When browser tools are unavailable

If Stagehand does not initialize, `executionContext` is **`null`** and the socket handler runs agents **without** `navigate_to_url` / `click_element` / `extract_data` — **text-only** web reasoning from the LLM plus any **Perplexity** tool if `PERPLEXITY_API_KEY` is set.

**Implication:** Without working Stagehand + OpenAI, the product **cannot** visually drive the web; it can still **answer** from search/LLM where keys allow.

---

## Dual UI: overlay vs Chrome

- **NexaOS Electron window** — Voice UI (transcript, mic, status). Transparent overlay; not where Amazon/YouTube/etc. render.
- **Chrome/Chromium window** — **Live websites** as any sighted user would see them (e.g. Amazon homepage with header, carousels, account popovers, duplicate “Sign in” buttons).

This is **by design** (debuggability, trust, “see what the agent did”). Agent instructions should **disambiguate** controls (“Sign in in the top-right account menu” vs “Sign in in the promotional card”).

**Optional screenshot:** place under `docs/figures/stagehand-amazon-chrome.png` and link from [NEXAOS.md](./NEXAOS.md).

---

## Typical page complexity (e-commerce example)

- **Header** search + category dropdown; **Account** menus with **popovers** (no full navigation).
- **Carousels** with Previous/Next — may need explicit clicks, not only scroll.
- **Duplicate CTAs** — multiple “Sign in” / “Shop” targets; spatially specific `act()` strings help.
- **Lazy-loaded rows** — scroll-and-retry in `act()` mitigates partially.

---

## Code map

| Concern | File |
|---------|------|
| Stagehand init, `ExecutionContext` | `server/src/lib/stagehand.ts` |
| `web_search`, browser tools | `server/src/agents/tools.ts` |
| Handler gets `executionContext` | `server/src/socket/handler.ts` |
| Stagehand init + graceful fail | `server/src/index.ts` |
| Commerce / General agents | `server/src/agents/commerce.ts`, `general.ts` |

---

## Future implementation ideas (not committed)

- Headless or background browser; Browserbase remote  
- Multi-tab strategies  
- Stronger e-commerce prompt rules (confirm before login/checkout)  
- User approval gates for sensitive actions  

Track in issues or [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md) follow-ups.
