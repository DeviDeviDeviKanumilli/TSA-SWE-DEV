import { Stagehand } from "@browserbasehq/stagehand";
import type { ZodTypeAny } from "zod";
import os from "os";
import path from "path";
import { existsSync, mkdirSync } from "fs";
import type {
  ExtractResult,
  ActResult,
  ObserveResult,
  NavigateResult,
  ExecutionContext,
} from "../types/index.js";

let instance: Stagehand | null = null;

function parseHeadless(): boolean {
  const v = process.env.STAGEHAND_HEADLESS?.trim().toLowerCase();
  return v === "true" || v === "1" || v === "yes";
}

/** Default navigation timeout for `navigate_to_url` (ms). */
function navTimeoutMs(): number {
  const raw = parseInt(process.env.STAGEHAND_NAV_TIMEOUT_MS || "30000", 10);
  if (Number.isNaN(raw)) return 30_000;
  return Math.min(120_000, Math.max(5_000, raw));
}

/**
 * Locate Google Chrome / Chromium. Returns the path or null if not found.
 * Stagehand can still launch bundled Chromium when this is null.
 */
function findChrome(): string | null {
  const candidates = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ];
  for (const p of candidates) {
    if (existsSync(p)) return p;
  }
  return null;
}

/**
 * Initialize Stagehand with a visible browser instance.
 * Prefers Google Chrome with an isolated profile; falls back to bundled Chromium.
 * Call once at server startup.
 */
export async function initStagehand(): Promise<void> {
  if (instance) return;

  if (!process.env.OPENAI_API_KEY) {
    console.warn(
      "OPENAI_API_KEY not set — Stagehand browser automation will be unavailable",
    );
    return;
  }

  const chromePath = findChrome();
  const userDataDir = path.join(os.tmpdir(), "rcy-chrome-profile");

  // Ensure the profile directory exists before Chrome tries to write to it
  mkdirSync(userDataDir, { recursive: true });

  if (chromePath) {
    console.log("[Stagehand] Using Google Chrome:", chromePath);
  } else {
    console.log("[Stagehand] Google Chrome not found — falling back to bundled Chromium");
  }

  const headless = parseHeadless();

  instance = new Stagehand({
    env: "LOCAL",
    model: {
      modelName: "openai/gpt-4.1",
      apiKey: process.env.OPENAI_API_KEY,
    },
    localBrowserLaunchOptions: {
      headless,
      ...(chromePath ? { executablePath: chromePath } : {}),
      userDataDir,
    },
    verbose: 0,
  });

  await instance.init();

  // CDP can connect before any top-level page exists — ensure one tab for navigate_to_url.
  try {
    const ctx = instance.context;
    if (ctx.pages().length === 0) {
      await ctx.newPage("about:blank");
      console.log("[Stagehand] Opened an initial browser tab for navigation.");
    }
  } catch (err) {
    console.warn(
      "[Stagehand] Could not ensure an initial page (navigation may fail until a tab opens):",
      err instanceof Error ? err.message : err,
    );
  }

  console.log(
    `Stagehand initialized — ${headless ? "headless" : "visible"} ${chromePath ? "Chrome" : "Chromium"} running`,
  );
}

/** Return the singleton Stagehand instance, or null if not initialized. */
export function getStagehand(): Stagehand | null {
  return instance;
}

/** Gracefully close the browser and release resources. */
export async function closeStagehand(): Promise<void> {
  if (!instance) return;
  try {
    await instance.close();
  } catch {
    // best-effort cleanup
  }
  instance = null;
}

/**
 * Create an ExecutionContext that wraps Stagehand.
 * Every method catches errors and returns a typed result — never throws.
 */
export function createExecutionContext(): ExecutionContext | null {
  if (!instance) return null;

  const stagehand = instance;

  return {
    async extract(
      instruction: string,
      schema?: ZodTypeAny,
    ): Promise<ExtractResult> {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const result = schema
          ? await stagehand.extract(instruction, schema as any)
          : await stagehand.extract(instruction);
        return {
          success: true,
          data: (typeof result === "object" ? result : { extraction: result }) as Record<string, unknown>,
        };
      } catch (err) {
        return {
          success: false,
          data: null,
          error: err instanceof Error ? err.message : String(err),
        };
      }
    },

    async act(instruction: string): Promise<ActResult> {
      const MAX_RETRIES = 3;

      async function attemptAct(): Promise<ActResult> {
        try {
          const result = await stagehand.act(instruction);
          const page = stagehand.context.pages()[0];
          return {
            success: result.success,
            description: result.actionDescription || result.message,
            newUrl: page?.url() ?? undefined,
          };
        } catch (err) {
          return {
            success: false,
            description: "",
            error: err instanceof Error ? err.message : String(err),
          };
        }
      }

      for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
        const result = await attemptAct();
        if (result.success) return result;

        if (attempt < MAX_RETRIES) {
          console.log(`[stagehand] act() attempt ${attempt} failed, scrolling down and retrying...`);
          try {
            const page = stagehand.context.pages()[0];
            if (page) {
              await page.evaluate(() => window.scrollBy(0, 400));
              await new Promise((r) => setTimeout(r, 500));
            }
          } catch {
            // scroll failed — still retry
          }
        } else {
          console.log(`[stagehand] act() failed after ${MAX_RETRIES} attempts: ${result.error}`);
          return result;
        }
      }

      // Unreachable, but satisfies TS
      return { success: false, description: "", error: "Max retries exceeded" };
    },

    async observe(instruction?: string): Promise<ObserveResult> {
      try {
        const actions = instruction
          ? await stagehand.observe(instruction)
          : await stagehand.observe();
        return {
          success: true,
          actions: actions.map((a) => ({
            description: a.description,
            selector: a.selector,
            method: a.method,
          })),
        };
      } catch (err) {
        return {
          success: false,
          actions: [],
          error: err instanceof Error ? err.message : String(err),
        };
      }
    },

    async navigate(url: string): Promise<NavigateResult> {
      try {
        const ctx = stagehand.context;
        let page = ctx.pages()[0];
        if (!page) {
          console.log("[Stagehand] No tab open — creating one before navigation.");
          page = await ctx.newPage("about:blank");
        }
        console.log(`[Stagehand] Navigating to: ${url}`);
        const timeoutMs = navTimeoutMs();
        await page.goto(url, { waitUntil: "domcontentloaded", timeoutMs });
        const finalUrl = page.url();
        const title = await page.title();
        console.log(`[stagehand] navigation complete: ${title} (${finalUrl})`);
        return { success: true, finalUrl, pageTitle: title };
      } catch (err) {
        console.warn(`[Stagehand] Navigation error for ${url}:`, err instanceof Error ? err.message : err);
        return {
          success: false,
          finalUrl: "",
          pageTitle: "",
          error: err instanceof Error ? err.message : String(err),
        };
      }
    },
  };
}
