/**
 * Local knowledge base (SQLite) — replaces external Elasticsearch.
 * Same KnowledgeBase interface; search uses tokenized LIKE (no cloud vectors).
 */
import SqliteDatabase from "better-sqlite3";

type SqliteDb = InstanceType<typeof SqliteDatabase>;
import { mkdirSync, readFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import type {
  UserProfile,
  PageVisit,
  ProductViewed,
  ConversationEntry,
  KnowledgeBase,
} from "../types/index.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

let seedProfile: UserProfile | null = null;
try {
  const profilePath = join(__dirname, "../../data/seed-user-profile.json");
  seedProfile = JSON.parse(readFileSync(profilePath, "utf-8"));
} catch {
  seedProfile = null;
}

function defaultDbPath(): string {
  if (process.env.SQLITE_DB_PATH?.trim()) {
    return process.env.SQLITE_DB_PATH.trim();
  }
  return join(process.cwd(), "data", "kb.sqlite");
}

function migrate(db: SqliteDb): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS kb_profiles (
      session_id TEXT PRIMARY KEY,
      profile_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS kb_page_visits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      url TEXT NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL DEFAULT '',
      user_query TEXT,
      agent_category TEXT NOT NULL,
      timestamp TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_kb_page_session ON kb_page_visits(session_id);
    CREATE INDEX IF NOT EXISTS idx_kb_page_ts ON kb_page_visits(timestamp DESC);

    CREATE TABLE IF NOT EXISTS kb_products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      url TEXT NOT NULL,
      title TEXT NOT NULL,
      name TEXT NOT NULL,
      price TEXT,
      rating TEXT,
      store TEXT,
      timestamp TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_kb_prod_session ON kb_products(session_id);
    CREATE INDEX IF NOT EXISTS idx_kb_prod_ts ON kb_products(timestamp DESC);

    CREATE TABLE IF NOT EXISTS kb_conversations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      role TEXT NOT NULL,
      text TEXT NOT NULL,
      agent_category TEXT,
      timestamp TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_kb_conv_session ON kb_conversations(session_id);
    CREATE INDEX IF NOT EXISTS idx_kb_conv_ts ON kb_conversations(timestamp DESC);
  `);
}

function openDatabase(): SqliteDb {
  const path = defaultDbPath();
  mkdirSync(dirname(path), { recursive: true });
  const db = new SqliteDatabase(path);
  db.pragma("journal_mode = WAL");
  migrate(db);
  console.log(`[Knowledge] SQLite open: ${path}`);
  return db;
}

function tokenize(query: string): string[] {
  return query
    .toLowerCase()
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
}

/**
 * Open DB and return KnowledgeBase, or null if open/migrate fails.
 */
export async function initKnowledgeBase(): Promise<KnowledgeBase | null> {
  try {
    const db = openDatabase();
    return buildKnowledgeBase(db);
  } catch (err) {
    console.warn(
      "[Knowledge] SQLite init failed — knowledge base DISABLED:",
      err instanceof Error ? err.message : err,
    );
    return null;
  }
}

function buildKnowledgeBase(db: SqliteDb): KnowledgeBase {
  const insertPage = db.prepare(`
    INSERT INTO kb_page_visits (session_id, url, title, content, user_query, agent_category, timestamp)
    VALUES (@sessionId, @url, @title, @content, @userQuery, @agentCategory, @timestamp)
  `);

  const insertProduct = db.prepare(`
    INSERT INTO kb_products (session_id, url, title, name, price, rating, store, timestamp)
    VALUES (@sessionId, @url, @title, @name, @price, @rating, @store, @timestamp)
  `);

  const insertConv = db.prepare(`
    INSERT INTO kb_conversations (session_id, role, text, agent_category, timestamp)
    VALUES (@sessionId, @role, @text, @agentCategory, @timestamp)
  `);

  return {
    isAvailable(): boolean {
      return true;
    },

    async getProfile(sessionId: string): Promise<UserProfile | null> {
      const row = db
        .prepare(
          "SELECT profile_json FROM kb_profiles WHERE session_id = ?",
        )
        .get(sessionId) as { profile_json: string } | undefined;

      if (row) {
        try {
          return JSON.parse(row.profile_json) as UserProfile;
        } catch {
          return seedProfile;
        }
      }

      if (seedProfile) {
        db.prepare(
          "INSERT INTO kb_profiles (session_id, profile_json) VALUES (?, ?)",
        ).run(sessionId, JSON.stringify(seedProfile));
        return seedProfile;
      }
      return null;
    },

    async updatePreference(
      sessionId: string,
      key: string,
      value: string,
    ): Promise<void> {
      const row = db
        .prepare(
          "SELECT profile_json FROM kb_profiles WHERE session_id = ?",
        )
        .get(sessionId) as { profile_json: string } | undefined;

      const base: UserProfile = row
        ? (JSON.parse(row.profile_json) as UserProfile)
        : seedProfile ?? {
            name: "User",
            preferences: {
              budget: "",
              currency: "USD",
              preferredStores: "",
            },
          };

      base.preferences = base.preferences ?? {
        budget: "",
        currency: "USD",
        preferredStores: "",
      };
      (base.preferences as Record<string, string>)[key] = value;

      db.prepare(
        "INSERT INTO kb_profiles (session_id, profile_json) VALUES (?, ?) ON CONFLICT(session_id) DO UPDATE SET profile_json = excluded.profile_json",
      ).run(sessionId, JSON.stringify(base));
    },

    async indexPageVisit(data: PageVisit): Promise<void> {
      try {
        insertPage.run({
          sessionId: data.sessionId,
          url: data.url,
          title: data.title,
          content: data.content ?? "",
          userQuery: data.userQuery ?? null,
          agentCategory: data.agentCategory,
          timestamp: data.timestamp,
        });
      } catch (e) {
        console.warn("[Knowledge] indexPageVisit:", e);
      }
    },

    async indexProductViewed(data: ProductViewed): Promise<void> {
      try {
        insertProduct.run({
          sessionId: data.sessionId,
          url: data.url,
          title: data.title,
          name: data.name,
          price: data.price ?? null,
          rating: data.rating ?? null,
          store: data.store ?? null,
          timestamp: data.timestamp,
        });
      } catch (e) {
        console.warn("[Knowledge] indexProductViewed:", e);
      }
    },

    async searchBrowsingHistory(
      query: string,
      sessionId?: string,
      limit = 5,
    ): Promise<PageVisit[]> {
      const tokens = tokenize(query);
      if (tokens.length === 0) return [];

      const cols = ["url", "title", "content", "user_query"];
      const { sql, params } = buildTokenWhere("kb_page_visits", cols, tokens, sessionId);
      const rows = db
        .prepare(
          `SELECT * FROM kb_page_visits WHERE ${sql} ORDER BY timestamp DESC LIMIT ?`,
        )
        .all(...params, limit) as Record<string, unknown>[];

      return rows.map(rowToPageVisit);
    },

    async searchProductsViewed(
      query: string,
      sessionId?: string,
      limit = 5,
    ): Promise<ProductViewed[]> {
      const tokens = tokenize(query);
      if (tokens.length === 0) return [];

      const cols = ["url", "title", "name", "store", "price"];
      const { sql, params } = buildTokenWhere("kb_products", cols, tokens, sessionId);
      const rows = db
        .prepare(
          `SELECT * FROM kb_products WHERE ${sql} ORDER BY timestamp DESC LIMIT ?`,
        )
        .all(...params, limit) as Record<string, unknown>[];

      return rows.map(rowToProduct);
    },

    async fetchMemoryContext(
      query: string,
      sessionId?: string,
    ): Promise<string> {
      try {
        const [pages, products, conversations] = await Promise.all([
          this.searchBrowsingHistory(query, sessionId, 3),
          this.searchProductsViewed(query, sessionId, 3),
          this.searchConversationHistory(query, sessionId, 3),
        ]);

        const parts: string[] = [];
        if (pages.length > 0) {
          parts.push(
            `Previously visited pages: ${pages.map((p) => `"${p.title}" (${p.url})`).join(", ")}`,
          );
        }
        if (products.length > 0) {
          parts.push(
            `Previously viewed products: ${products.map((p) => `${p.name}${p.price ? ` ($${p.price})` : ""}${p.store ? ` at ${p.store}` : ""}`).join(", ")}`,
          );
        }
        if (conversations.length > 0) {
          parts.push(
            `Related earlier conversation: ${conversations.map((c) => `${c.role}: "${c.text.slice(0, 100)}"`).join("; ")}`,
          );
        }
        return parts.join(". ");
      } catch {
        return "";
      }
    },

    async indexConversation(entry: ConversationEntry): Promise<void> {
      try {
        insertConv.run({
          sessionId: entry.sessionId,
          role: entry.role,
          text: entry.text,
          agentCategory: entry.agentCategory ?? null,
          timestamp: entry.timestamp,
        });
      } catch (e) {
        console.warn("[Knowledge] indexConversation:", e);
      }
    },

    async searchConversationHistory(
      query: string,
      sessionId?: string,
      limit = 5,
    ): Promise<ConversationEntry[]> {
      const tokens = tokenize(query);
      if (tokens.length === 0) return [];

      const { sql, params } = buildTokenWhere(
        "kb_conversations",
        ["text"],
        tokens,
        sessionId,
      );
      const rows = db
        .prepare(
          `SELECT * FROM kb_conversations WHERE ${sql} ORDER BY timestamp DESC LIMIT ?`,
        )
        .all(...params, limit) as Record<string, unknown>[];

      return rows.map(rowToConversation);
    },

    async restoreConversation(
      sessionId: string,
      limit = 50,
    ): Promise<ConversationEntry[]> {
      const rows = db
        .prepare(
          "SELECT * FROM kb_conversations WHERE session_id = ? ORDER BY id ASC LIMIT ?",
        )
        .all(sessionId, limit) as Record<string, unknown>[];

      return rows.map(rowToConversation);
    },
  };
}

function buildTokenWhere(
  _table: string,
  textColumns: string[],
  tokens: string[],
  sessionId?: string,
): { sql: string; params: unknown[] } {
  const parts: string[] = [];
  const params: unknown[] = [];

  if (sessionId) {
    parts.push("session_id = ?");
    params.push(sessionId);
  }

  for (const t of tokens) {
    const like = `%${t.replace(/%/g, "\\%").replace(/_/g, "\\_")}%`;
    const ors = textColumns.map((c) => `lower(COALESCE(${c}, '')) LIKE ?`);
    parts.push(`(${ors.join(" OR ")})`);
    for (let i = 0; i < textColumns.length; i++) params.push(like);
  }

  return { sql: parts.join(" AND "), params };
}

function rowToPageVisit(r: Record<string, unknown>): PageVisit {
  return {
    url: r.url as string,
    title: r.title as string,
    content: (r.content as string) ?? "",
    sessionId: r.session_id as string,
    userQuery: (r.user_query as string) ?? undefined,
    agentCategory: r.agent_category as PageVisit["agentCategory"],
    timestamp: r.timestamp as string,
  };
}

function rowToProduct(r: Record<string, unknown>): ProductViewed {
  return {
    url: r.url as string,
    title: r.title as string,
    name: r.name as string,
    price: (r.price as string) ?? undefined,
    rating: (r.rating as string) ?? undefined,
    store: (r.store as string) ?? undefined,
    sessionId: r.session_id as string,
    timestamp: r.timestamp as string,
  };
}

function rowToConversation(r: Record<string, unknown>): ConversationEntry {
  return {
    sessionId: r.session_id as string,
    role: r.role as ConversationEntry["role"],
    text: r.text as string,
    agentCategory: r.agent_category as ConversationEntry["agentCategory"],
    timestamp: r.timestamp as string,
  };
}
