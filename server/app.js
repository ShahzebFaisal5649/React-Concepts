// A small router over plain request and response objects, shared by Vercel, local dev and tests.
import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { getDb } from "./db.js";

const scryptAsync = promisify(scrypt);
const COOKIE = "rc_session";
const SESSION_DAYS = 30;
const KINDS = ["learned", "bookmark", "solved"];
const LIMITS = { notes: 500, attempts: 300, marks: 500, snippets: 60 };
// How many documents of each kind an account may hold, and how large one may be (characters).
const STATES = { review: { count: 600, size: 600 }, plan: { count: 1, size: 4000 }, playground: { count: 40, size: 14000 } };

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const fail = (status, message) => { throw new HttpError(status, message); };

async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, 64);
  return `scrypt$${salt.toString("base64")}$${key.toString("base64")}`;
}
async function verifyPassword(password, stored) {
  const [, salt, key] = stored.split("$");
  const expected = Buffer.from(key, "base64");
  const actual = await scryptAsync(password, Buffer.from(salt, "base64"), expected.length);
  return timingSafeEqual(actual, expected);
}
const DUMMY_HASH = `scrypt$${"A".repeat(22)}==$${"A".repeat(86)}==`;
const tokenHash = (t) => createHash("sha256").update(t).digest("hex");

const str = (value, label, max, min = 1) => {
  const s = typeof value === "string" ? value.trim() : "";
  if (s.length < min) fail(400, min > 1 ? `${label} needs at least ${min} characters.` : `${label} is required.`);
  if (s.length > max) fail(400, `${label} is too long (${max} characters at most).`);
  return s;
};
const slug = (value, label = "Item") => (typeof value === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(value) ? value : fail(400, `${label} is not valid.`));
const emailOf = (value) => {
  const s = str(value, "Email", 120).toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? s : fail(400, "Enter a valid email address.");
};
const passwordOf = (value) => {
  if (typeof value !== "string" || value.length < 8) fail(400, "Use a password with at least 8 characters.");
  return value.length > 128 ? fail(400, "Password is too long.") : value;
};
const when = (value) => {
  const t = Date.parse(value);
  return Number.isFinite(t) && t > 0 && t < Date.now() + 60000 ? new Date(t).toISOString() : new Date().toISOString();
};
const int = (value, min, max) => (Number.isInteger(value) && value >= min && value <= max ? value : fail(400, "That score is not valid."));

async function rateLimit(db, key, limit, seconds) {
  const [row] = await db.query(
    `insert into rate_limits as r (key, count, reset_at) values ($1, 1, now() + make_interval(secs => $2))
     on conflict (key) do update set
       count = case when r.reset_at < now() then 1 else r.count + 1 end,
       reset_at = case when r.reset_at < now() then excluded.reset_at else r.reset_at end
     returning count`, [key, seconds]);
  if (row.count > limit) fail(429, "Too many attempts. Wait a few minutes and try again.");
}

async function startSession(q, ctx, userId) {
  const token = randomBytes(32).toString("base64url");
  await q("delete from sessions where expires_at < now()");
  await q("insert into sessions (token_hash, user_id, expires_at) values ($1,$2, now() + make_interval(days => $3))",
    [tokenHash(token), userId, SESSION_DAYS]);
  ctx.setCookie(token, SESSION_DAYS * 86400);
}
const publicUser = (u) => ({ name: u.name, email: u.email, createdAt: u.created_at, recovery: !!u.recovery_hash });

// Recovery codes: 16 characters without look-alikes (about 80 bits), shown once. Spaces, dashes and case do not matter.
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const newRecoveryCode = () => Array.from({ length: 16 }, (_, i) => (i && i % 4 === 0 ? "-" : "") + CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");
const codeHash = (code) => tokenHash(String(code || "").slice(0, 64).toUpperCase().replace(/[^A-Z0-9]/g, ""));

async function room(q, table, userId, limit, extra = "") {
  const [row] = await q(`select count(*)::int as n from ${table} where user_id=$1 ${extra}`, [userId]);
  if (row.n >= limit) fail(400, "You have reached the storage limit for this list. Delete some entries first.");
}

async function readData(q, userId) {
  const [marks, notes, attempts, snippets, states] = await Promise.all([
    q("select kind, item_id, created_at from marks where user_id=$1", [userId]),
    q("select id, topic_id, body, created_at, updated_at from notes where user_id=$1", [userId]),
    q("select id, mode, score, total, created_at from attempts where user_id=$1 order by created_at", [userId]),
    q("select exercise_id, code, updated_at from snippets where user_id=$1", [userId]),
    q("select kind, id, value from states where user_id=$1", [userId]),
  ]);
  const data = { learned: {}, bookmark: {}, solved: {}, notes: {}, attempts: [], code: {}, review: {}, plan: {}, playground: {} };
  for (const s of states) data[s.kind][s.id] = JSON.parse(s.value);
  for (const m of marks) data[m.kind][m.item_id] = m.created_at;
  for (const n of notes) data.notes[n.id] = { id: n.id, topicId: n.topic_id, body: n.body, createdAt: n.created_at, updatedAt: n.updated_at };
  data.attempts = attempts.map((a) => ({ id: a.id, mode: a.mode, score: a.score, total: a.total, at: a.created_at }));
  for (const s of snippets) data.code[s.exercise_id] = { code: s.code, updatedAt: s.updated_at };
  return data;
}

const saveNote = (q, userId, id, n) => q(
  `insert into notes as t (user_id, id, topic_id, body, created_at, updated_at) values ($1,$2,$3,$4,$5,$6)
   on conflict (user_id, id) do update set topic_id=excluded.topic_id, body=excluded.body, updated_at=excluded.updated_at`,
  [userId, slug(id, "Note"), slug(n.topicId, "Topic"), str(n.body, "Note", 4000), when(n.createdAt), when(n.updatedAt)]);
const saveAttempt = (q, userId, a) => {
  const total = int(a.total, 1, 100);
  return q("insert into attempts (user_id, id, mode, score, total, created_at) values ($1,$2,$3,$4,$5,$6) on conflict (user_id, id) do nothing",
    [userId, slug(a.id, "Attempt"), slug(a.mode, "Quiz"), int(a.score, 0, total), total, when(a.at)]);
};
const saveSnippet = (q, userId, id, code) => q(
  `insert into snippets (user_id, exercise_id, code) values ($1,$2,$3)
   on conflict (user_id, exercise_id) do update set code=excluded.code, updated_at=now()`,
  [userId, slug(id, "Exercise"), typeof code === "string" && code.length <= 8000 ? code : fail(400, "That code is too long to save.")]);
const kindOf = (kind) => (Object.hasOwn(STATES, kind) ? kind : fail(400, "That list is not valid."));
const saveState = (q, userId, kind, id, value) => {
  if (!value || typeof value !== "object" || Array.isArray(value)) fail(400, "Nothing to save.");
  const text = JSON.stringify(value);
  if (text.length > STATES[kind].size) fail(400, "That is too long to save.");
  return q(`insert into states (user_id, kind, id, value) values ($1,$2,$3,$4)
   on conflict (user_id, kind, id) do update set value=excluded.value, updated_at=now()`, [userId, kind, slug(id), text]);
};
const saveMark = (q, userId, kind, id, at) => q(
  "insert into marks (user_id, kind, item_id, created_at) values ($1,$2,$3,$4) on conflict (user_id, kind, item_id) do nothing",
  [userId, kind, slug(id), when(at)]);

const routes = [
  ["GET", "/health", async ({ db }) => ({ ok: true, accounts: !!db }), { public: true }],

  ["POST", "/signup", async (ctx) => {
    const { db, body } = ctx;
    await rateLimit(db, `signup:${ctx.ip}`, 10, 3600);
    const name = str(body.name, "Your name", 60, 2);
    const email = emailOf(body.email);
    const hash = await hashPassword(passwordOf(body.password));
    const recoveryCode = newRecoveryCode();
    return db.tx(async (q) => {
      const [user] = await q(
        "insert into users (email, name, password_hash, recovery_hash) values ($1,$2,$3,$4) on conflict (email) do nothing returning *",
        [email, name, hash, codeHash(recoveryCode)]);
      if (!user) fail(409, "An account with this email already exists. Sign in instead.");
      await startSession(q, ctx, user.id);
      return { user: publicUser(user), recoveryCode };
    });
  }, { public: true }],

  // A forgotten password: the recovery code stands in for it, once. No email is involved.
  ["POST", "/reset", async (ctx) => {
    const { db, body } = ctx;
    const email = emailOf(body.email);
    await rateLimit(db, `reset:${ctx.ip}:${email}`, 8, 900);
    await rateLimit(db, `reset-ip:${ctx.ip}`, 30, 900);
    const hash = await hashPassword(passwordOf(body.password));
    const recoveryCode = newRecoveryCode();
    return db.tx(async (q) => {
      // One statement checks and replaces the code, so it cannot be used twice.
      const [user] = await q("update users set password_hash=$1, recovery_hash=$2 where email=$3 and recovery_hash=$4 returning *",
        [hash, codeHash(recoveryCode), email, codeHash(body.code)]);
      if (!user) fail(401, "That email and recovery code do not match.");
      await q("delete from sessions where user_id=$1", [user.id]);
      await startSession(q, ctx, user.id);
      return { user: publicUser(user), recoveryCode };
    });
  }, { public: true }],

  ["POST", "/signin", async (ctx) => {
    const { db, body } = ctx;
    const email = emailOf(body.email);
    await rateLimit(db, `signin:${ctx.ip}:${email}`, 8, 900);
    await rateLimit(db, `signin-ip:${ctx.ip}`, 60, 900);
    const [user] = await db.query("select * from users where email=$1", [email]);
    // An unknown address is checked against a throwaway hash so timing does not reveal it.
    const ok = await verifyPassword(String(body.password || "").slice(0, 128), user?.password_hash || DUMMY_HASH);
    if (!user || !ok) fail(401, "Email or password is not correct.");
    await startSession(db.query, ctx, user.id);
    return { user: publicUser(user) };
  }, { public: true }],

  ["POST", "/signout", async (ctx) => {
    if (ctx.token) await ctx.db.query("delete from sessions where token_hash=$1", [tokenHash(ctx.token)]);
    ctx.setCookie("", 0);
    return { ok: true };
  }, { public: true }],

  ["GET", "/me", async ({ me }) => ({ user: me ? publicUser(me) : null }), { public: true }],

  ["PATCH", "/account", async ({ db, me, body }) => {
    const name = str(body.name, "Your name", 60, 2);
    const [user] = await db.query("update users set name=$1 where id=$2 returning *", [name, me.id]);
    return { user: publicUser(user) };
  }],

  ["POST", "/account/password", async (ctx) => {
    const { db, me, body } = ctx;
    await rateLimit(db, `password:${me.id}`, 8, 900);
    if (!(await verifyPassword(String(body.current || "").slice(0, 128), me.password_hash))) fail(400, "Your current password is not correct.");
    const hash = await hashPassword(passwordOf(body.password));
    return db.tx(async (q) => {
      await q("update users set password_hash=$1 where id=$2", [hash, me.id]);
      await q("delete from sessions where user_id=$1", [me.id]);
      await startSession(q, ctx, me.id);
      return { ok: true };
    });
  }],

  // Replaces the recovery code. Accounts made before codes existed get their first one here.
  ["POST", "/account/recovery", async ({ db, me, body }) => {
    await rateLimit(db, `recovery:${me.id}`, 8, 900);
    if (!(await verifyPassword(String(body.password || "").slice(0, 128), me.password_hash))) fail(400, "Your password is not correct.");
    const recoveryCode = newRecoveryCode();
    await db.query("update users set recovery_hash=$1 where id=$2", [codeHash(recoveryCode), me.id]);
    return { recoveryCode };
  }],

  ["DELETE", "/account", async (ctx) => {
    await rateLimit(ctx.db, `delete:${ctx.me.id}`, 8, 900);
    if (!(await verifyPassword(String(ctx.body.password || "").slice(0, 128), ctx.me.password_hash))) fail(400, "Your password is not correct.");
    await ctx.db.query("delete from users where id=$1", [ctx.me.id]);
    ctx.setCookie("", 0);
    return { ok: true };
  }],

  ["GET", "/data", async ({ db, me }) => readData(db.query, me.id)],

  ["PUT", "/marks", async ({ db, me, body }) => {
    if (!KINDS.includes(body.kind)) fail(400, "That list is not valid.");
    if (body.on) {
      await room(db.query, "marks", me.id, LIMITS.marks);
      await saveMark(db.query, me.id, body.kind, body.id);
    } else {
      await db.query("delete from marks where user_id=$1 and kind=$2 and item_id=$3", [me.id, body.kind, slug(body.id)]);
    }
    return { ok: true };
  }],

  ["PUT", "/notes/:id", async ({ db, me, params, body }) => {
    const [found] = await db.query("select 1 as x from notes where user_id=$1 and id=$2", [me.id, params.id]);
    if (!found) await room(db.query, "notes", me.id, LIMITS.notes);
    await saveNote(db.query, me.id, params.id, body);
    return { ok: true };
  }],

  ["DELETE", "/notes/:id", async ({ db, me, params }) => {
    await db.query("delete from notes where user_id=$1 and id=$2", [me.id, params.id]);
    return { ok: true };
  }],

  ["POST", "/attempts", async ({ db, me, body }) => {
    await room(db.query, "attempts", me.id, LIMITS.attempts);
    await saveAttempt(db.query, me.id, body);
    return { ok: true };
  }],

  ["PUT", "/snippets/:id", async ({ db, me, params, body }) => {
    const [found] = await db.query("select 1 as x from snippets where user_id=$1 and exercise_id=$2", [me.id, params.id]);
    if (!found) await room(db.query, "snippets", me.id, LIMITS.snippets);
    await saveSnippet(db.query, me.id, params.id, body.code);
    return { ok: true };
  }],

  ["PUT", "/states/:kind/:id", async ({ db, me, params, body }) => {
    const kind = kindOf(params.kind);
    const [found] = await db.query("select 1 as x from states where user_id=$1 and kind=$2 and id=$3", [me.id, kind, params.id]);
    if (!found) {
      const [row] = await db.query("select count(*)::int as n from states where user_id=$1 and kind=$2", [me.id, kind]);
      if (row.n >= STATES[kind].count) fail(400, "You have reached the storage limit for this list. Delete some entries first.");
    }
    await saveState(db.query, me.id, kind, params.id, body.value);
    return { ok: true };
  }],

  ["DELETE", "/states/:kind/:id", async ({ db, me, params }) => {
    await db.query("delete from states where user_id=$1 and kind=$2 and id=$3", [me.id, kindOf(params.kind), params.id]);
    return { ok: true };
  }],

  // Adds what was saved on this device to the account. Existing account entries win for code.
  ["POST", "/import", async (ctx) => {
    const { db, me, body } = ctx;
    await rateLimit(db, `import:${me.id}`, 20, 900);
    const entries = (o) => Object.entries(o && typeof o === "object" ? o : {});
    return db.tx(async (q) => {
      for (const kind of KINDS) for (const [id, at] of entries(body[kind]).slice(0, 150)) await saveMark(q, me.id, kind, id, at);
      for (const [id, n] of entries(body.notes).slice(0, 200)) await saveNote(q, me.id, id, n || {});
      for (const a of (Array.isArray(body.attempts) ? body.attempts : []).slice(-100)) await saveAttempt(q, me.id, a || {});
      const have = new Set((await q("select exercise_id from snippets where user_id=$1", [me.id])).map((r) => r.exercise_id));
      for (const [id, s] of entries(body.code).slice(0, LIMITS.snippets)) if (!have.has(id)) await saveSnippet(q, me.id, id, s?.code);
      // What the account already holds wins.
      const known = new Set((await q("select kind, id from states where user_id=$1", [me.id])).map((r) => `${r.kind}/${r.id}`));
      for (const [kind, { count }] of Object.entries(STATES)) {
        let room = count - [...known].filter((k) => k.startsWith(`${kind}/`)).length;
        for (const [id, value] of entries(body[kind])) {
          if (room <= 0) break;
          if (!known.has(`${kind}/${id}`)) { await saveState(q, me.id, kind, id, value); room--; }
        }
      }
      return readData(q, me.id);
    });
  }],
].map(([method, path, handler, opts = {}]) => ({
  method, handler, public: !!opts.public,
  keys: [...path.matchAll(/:(\w+)/g)].map((m) => m[1]),
  regex: new RegExp(`^${path.replace(/:\w+/g, "([A-Za-z0-9_-]{1,64})")}$`),
}));

const readCookie = (header = "") => header.split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1) || "";
const reply = (status, data, headers = {}) => ({
  status, body: JSON.stringify(data),
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers },
});

export async function handle({ method, path, headers = {}, body = {}, ip = "local" }, db) {
  const cookies = [];
  const secure = headers["x-forwarded-proto"] === "https" ? "; Secure" : "";
  try {
    // Used by the HTTP status code lesson: answers with whatever status is asked for.
    const status = method === "GET" && /^\/status\/(200|201|400|401|403|404|418|500|503)$/.exec(path);
    if (status) return reply(Number(status[1]), { status: Number(status[1]) });

    let route, match;
    for (const r of routes) if (r.method === method && (match = r.regex.exec(path))) { route = r; break; }
    if (!route) return reply(404, { error: "Not found." });
    // Cross-site forms cannot set this header, which blocks request forgery.
    if (method !== "GET" && headers["x-requested-with"] !== "react-concepts") return reply(403, { error: "Request blocked." });

    db = db === undefined ? await getDb() : db;
    if (!db) {
      if (path === "/health") return reply(200, { ok: true, accounts: false });
      if (path === "/me") return reply(200, { user: null, accounts: false });
      return reply(503, { error: "Accounts are unavailable right now.", code: "no_database" });
    }

    const token = readCookie(headers.cookie);
    let me = null;
    if (token) {
      [me = null] = await db.query("select u.* from sessions s join users u on u.id=s.user_id where s.token_hash=$1 and s.expires_at > now()", [tokenHash(token)]);
    }
    if (!route.public && !me) return reply(401, { error: "Sign in to continue." });

    const out = await route.handler({
      db, me, token, ip,
      params: Object.fromEntries(route.keys.map((k, i) => [k, match[i + 1]])),
      body: body && typeof body === "object" ? body : {},
      setCookie: (value, maxAge) => cookies.push(`${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`),
    });
    return reply(200, out, cookies.length ? { "Set-Cookie": cookies.at(-1) } : {});
  } catch (e) {
    if (e instanceof HttpError) return reply(e.status, { error: e.message });
    console.error("API error:", e.message);
    return reply(500, { error: "Something went wrong on our side. Please try again." });
  }
}

// Node's http request and response, as used by Vercel and the local servers.
export async function nodeHandler(req, res) {
  const url = new URL(req.url, "http://x");
  const path = `/${(url.searchParams.get("path") ?? url.pathname.replace(/^.*?\/api\/?/, "")).replace(/^\/|\/$/g, "")}`;
  let body = req.body;
  if (body === undefined && req.method !== "GET") {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 1024 * 1024) { res.statusCode = 413; return res.end('{"error":"That upload is too large."}'); }
      chunks.push(chunk);
    }
    body = Buffer.concat(chunks).toString();
  }
  if (typeof body === "string") {
    try { body = body ? JSON.parse(body) : {}; } catch { body = {}; }
  }
  const forwarded = String(req.headers["x-real-ip"] || req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  const out = await handle({ method: req.method, path, headers: req.headers, body, ip: forwarded || req.socket?.remoteAddress || "local" });
  res.statusCode = out.status;
  for (const [k, value] of Object.entries(out.headers)) res.setHeader(k, value);
  res.end(out.body);
}
