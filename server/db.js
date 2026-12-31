// Postgres access. DATABASE_URL (or POSTGRES_URL) in production; an embedded PGlite for local work and tests.
import { SCHEMA, SCHEMA_NAME, SCHEMA_VERSION } from "./schema.js";

// Table names are qualified here because a pooled connection cannot rely on a session search_path.
const TABLES = "meta|users|sessions|rate_limits|marks|notes|attempts|snippets|states";
const TABLE_REF = new RegExp(`\\b(from|join|into|update|references|table if not exists|alter table)\\s+(${TABLES})\\b`, "gi");
export const qualify = (sql) => sql.replace(TABLE_REF, `$1 ${SCHEMA_NAME}.$2`);

const TIMESTAMPTZ = 1184;
const iso = (v) => new Date(v).toISOString();

async function connectPg(url) {
  const pg = (await import("pg")).default;
  pg.types.setTypeParser(TIMESTAMPTZ, iso);
  const local = /@(localhost|127\.0\.0\.1)/.test(url);
  const pool = new pg.Pool({ connectionString: url, max: 3, ssl: local || /sslmode=/.test(url) ? undefined : { rejectUnauthorized: true } });
  const wrap = (c) => async (sql, params = []) => (await c.query(qualify(sql), params)).rows;
  return {
    query: wrap(pool),
    async tx(fn) {
      const client = await pool.connect();
      try {
        await client.query("begin");
        const out = await fn(wrap(client));
        await client.query("commit");
        return out;
      } catch (e) {
        await client.query("rollback");
        throw e;
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  };
}

export async function connectPglite(dir) {
  // The name is built at run time so the production bundle never includes PGlite.
  const name = ["@electric-sql", "pglite"].join("/");
  const { PGlite } = await import(name);
  const db = new PGlite({ dataDir: dir, parsers: { [TIMESTAMPTZ]: iso } });
  const wrap = (c) => async (sql, params = []) => (await c.query(qualify(sql), params)).rows;
  return { query: wrap(db), tx: (fn) => db.transaction((t) => fn(wrap(t))), close: () => db.close() };
}

// Safe on every cold start: the version check makes the usual case one query, and an advisory
// lock stops two instances creating tables at once.
export async function migrate(db) {
  const [found] = await db.query(`select to_regclass('${SCHEMA_NAME}.meta') is not null as ok`);
  if (found.ok) {
    const [row] = await db.query("select version from meta");
    if (row?.version >= SCHEMA_VERSION) return db;
  }
  await db.tx(async (q) => {
    await q("select pg_advisory_xact_lock(72700431)");
    await q(`create schema if not exists ${SCHEMA_NAME}`);
    for (const statement of SCHEMA) await q(statement);
    await q("insert into meta (id, version) values (1, $1) on conflict (id) do update set version=excluded.version", [SCHEMA_VERSION]);
  });
  return db;
}

let shared;
// Resolves to null in production when no database is configured, so the site still works signed out.
export function getDb() {
  shared ??= (async () => {
    const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    if (url) return migrate(await connectPg(url));
    // `vite preview` runs with NODE_ENV=production, so the local server says it is local.
    if (process.env.VERCEL || (process.env.NODE_ENV === "production" && !process.env.LOCAL_DB)) return null;
    return migrate(await connectPglite(process.env.PGLITE_DIR));
  })().catch((e) => { shared = undefined; throw e; });
  return shared;
}
