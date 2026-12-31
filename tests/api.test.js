import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { handle } from "../server/app.js";
import { connectPglite, migrate, qualify } from "../server/db.js";

let db;
before(async () => { db = await migrate(await connectPglite()); });
after(() => db.close());

// A tiny client with its own cookie jar.
function client(ip, store) {
  let cookie = "";
  return async (method, path, body) => {
    const res = await handle({ method, path, body, ip, headers: { cookie, "x-requested-with": "react-concepts" } }, store === undefined ? db : store);
    if (res.headers["Set-Cookie"]) cookie = res.headers["Set-Cookie"].split(";")[0];
    return { status: res.status, data: JSON.parse(res.body), headers: res.headers };
  };
}
const ada = client("a"), grace = client("b");
const account = { name: "Ada Test", email: "ada@example.com", password: "a-long-password" };

test("every table is created in the react_concepts schema and none in public", async () => {
  const rows = await db.query("select table_schema as s, table_name as t from information_schema.tables where table_schema in ('public','react_concepts')");
  assert.deepEqual(rows.filter((r) => r.s === "public"), []);
  assert.deepEqual(rows.map((r) => r.t).sort(), ["attempts", "marks", "meta", "notes", "rate_limits", "sessions", "snippets", "states", "users"]);
  assert.match(qualify("select * from users u join sessions s on 1=1"), /from react_concepts\.users u join react_concepts\.sessions/);
});

test("sign up stores a salted hash and starts a session", async () => {
  const res = await ada("POST", "/signup", account);
  assert.equal(res.status, 200);
  assert.match(res.headers["Set-Cookie"], /HttpOnly; SameSite=Lax/);
  assert.equal((await ada("GET", "/me")).data.user.email, "ada@example.com");
  const [row] = await db.query("select password_hash from users");
  assert.match(row.password_hash, /^scrypt\$/);
  assert.equal((await grace("POST", "/signup", { ...account, email: "ADA@example.com" })).status, 409);
  assert.equal((await grace("POST", "/signup", { ...account, email: "x", password: "short" })).status, 400);
});

test("signed-out requests and requests without the header are refused", async () => {
  assert.equal((await client("x")("GET", "/data")).status, 401);
  assert.equal((await handle({ method: "POST", path: "/signin", headers: {}, body: {} }, db)).status, 403);
  assert.equal((await client("x")("GET", "/status/500")).status, 500);
});

test("progress, notes, quiz scores and code are saved per account", async () => {
  await ada("PUT", "/marks", { kind: "learned", id: "spa", on: true });
  await ada("PUT", "/marks", { kind: "bookmark", id: "spa", on: true });
  await ada("PUT", "/marks", { kind: "bookmark", id: "spa", on: false });
  await ada("PUT", "/notes/n1", { topicId: "spa", body: "One HTML document" });
  await ada("PUT", "/notes/n1", { topicId: "spa", body: "One HTML document, many views" });
  await ada("POST", "/attempts", { id: "q1", mode: "mixed", score: 7, total: 10 });
  await ada("PUT", "/snippets/counter", { code: "function App() {}" });
  const { data } = await ada("GET", "/data");
  assert.ok(data.learned.spa);
  assert.deepEqual(data.bookmark, {});
  assert.equal(data.notes.n1.body, "One HTML document, many views");
  assert.equal(data.attempts[0].score, 7);
  assert.equal(data.code.counter.code, "function App() {}");
  assert.equal((await ada("POST", "/attempts", { id: "q2", mode: "mixed", score: 11, total: 10 })).status, 400);
});

test("one account can never read or change another's data", async () => {
  await grace("POST", "/signup", { ...account, email: "grace@example.com" });
  await grace("DELETE", "/notes/n1");
  await grace("PUT", "/notes/n1", { topicId: "spa", body: "mine" });
  assert.equal(Object.keys((await grace("GET", "/data")).data.learned).length, 0);
  assert.equal((await ada("GET", "/data")).data.notes.n1.body, "One HTML document, many views");
});

test("import merges what was saved on the device", async () => {
  const res = await grace("POST", "/import", {
    learned: { "why-react": "2026-01-02T00:00:00Z" },
    attempts: [{ id: "d1", mode: "topics", score: 3, total: 8 }],
    code: { counter: { code: "const a = 1;" } },
  });
  assert.equal(res.status, 200);
  assert.ok(res.data.learned["why-react"]);
  assert.equal(res.data.code.counter.code, "const a = 1;");
});

test("password change ends other sessions, and deleting the account removes the data", async () => {
  const second = client("c");
  await second("POST", "/signin", { email: account.email, password: account.password });
  assert.equal((await ada("POST", "/account/password", { current: "wrong-password", password: "another-long-one" })).status, 400);
  assert.equal((await ada("POST", "/account/password", { current: account.password, password: "another-long-one" })).status, 200);
  assert.equal((await second("GET", "/data")).status, 401);
  assert.equal((await ada("DELETE", "/account", { password: "another-long-one" })).status, 200);
  assert.equal((await db.query("select count(*)::int as n from notes"))[0].n, 1);
});

test("sign-in attempts are rate limited", async () => {
  const bot = client("z");
  let last;
  for (let i = 0; i < 9; i++) last = await bot("POST", "/signin", { email: "nobody@example.com", password: "guess-guess" });
  assert.equal(last.status, 429);
});

test("without a database the site still answers and says accounts are unavailable", async () => {
  const offline = client("n", null);
  assert.deepEqual((await offline("GET", "/me")).data, { user: null, accounts: false });
  assert.equal((await offline("POST", "/signin", { email: "a@b.co", password: "12345678" })).status, 503);
});

test("review cards, the study plan and playgrounds are kept per account, with limits", async () => {
  const lin = client("d"), eve = client("e");
  await lin("POST", "/signup", { ...account, email: "lin@example.com" });
  await eve("POST", "/signup", { ...account, email: "eve@example.com" });
  assert.equal((await lin("PUT", "/states/playground/p1", { value: { name: "Todo", code: "function App() {}" } })).status, 200);
  assert.equal((await lin("PUT", "/states/plan/main", { value: { perDay: 3 } })).status, 200);
  assert.equal((await lin("PUT", "/states/plan/other", { value: { perDay: 1 } })).status, 400);
  assert.equal((await lin("PUT", "/states/secrets/x", { value: {} })).status, 400);
  assert.equal((await lin("PUT", "/states/review/c1", { value: "text" })).status, 400);
  assert.equal((await lin("PUT", "/states/review/c1", { value: { a: "x".repeat(700) } })).status, 400);
  assert.equal((await lin("GET", "/data")).data.playground.p1.name, "Todo");
  assert.deepEqual((await eve("GET", "/data")).data.playground, {});
  await eve("DELETE", "/states/playground/p1");
  assert.equal((await lin("GET", "/data")).data.plan.main.perDay, 3);
  assert.equal((await lin("GET", "/data")).data.playground.p1.name, "Todo");
  await lin("DELETE", "/states/playground/p1");
  assert.deepEqual((await lin("GET", "/data")).data.playground, {});
  const merged = await lin("POST", "/import", { plan: { main: { perDay: 9 } }, review: { c9: { reps: 1 } } });
  assert.equal(merged.data.plan.main.perDay, 3);
  assert.equal(merged.data.review.c9.reps, 1);
});

test("a second version of the schema is applied to a database that already has the first", async () => {
  await db.query("drop table react_concepts.states");
  await db.query("update meta set version=1");
  await migrate(db);
  assert.equal((await db.query("select count(*)::int as n from states"))[0].n, 0);
});

test("a recovery code sets a new password once and signs out other devices", async () => {
  const me = client("r1"), other = client("r2"), away = client("r3");
  const who = { name: "Reset Test", email: "reset@example.com", password: "first-password" };
  const made = await me("POST", "/signup", who);
  const code = made.data.recoveryCode;
  assert.match(code, /^[A-Z2-9]{4}(-[A-Z2-9]{4}){3}$/);
  assert.equal(made.data.user.recovery, true);
  const [row] = await db.query("select recovery_hash from users where email=$1", [who.email]);
  assert.ok(row.recovery_hash && !row.recovery_hash.includes(code.replaceAll("-", "")));
  await other("POST", "/signin", who);

  const wrong = await away("POST", "/reset", { email: who.email, code: "AAAA-AAAA-AAAA-AAAA", password: "second-password" });
  assert.equal(wrong.status, 401);
  assert.equal((await away("POST", "/reset", { email: "nobody@example.com", code, password: "second-password" })).data.error, wrong.data.error);

  const done = await away("POST", "/reset", { email: "RESET@example.com", code: code.toLowerCase().replaceAll("-", " "), password: "second-password" });
  assert.equal(done.status, 200);
  assert.notEqual(done.data.recoveryCode, code);
  assert.equal((await away("GET", "/me")).data.user.email, who.email);
  assert.equal((await me("GET", "/me")).data.user, null);
  assert.equal((await other("GET", "/me")).data.user, null);
  assert.equal((await me("POST", "/reset", { email: who.email, code, password: "third-password" })).status, 401);
  assert.equal((await me("POST", "/signin", who)).status, 401);
  assert.equal((await me("POST", "/signin", { ...who, password: "second-password" })).status, 200);

  assert.equal((await me("POST", "/account/recovery", { password: "nope-nope" })).status, 400);
  const renewed = (await me("POST", "/account/recovery", { password: "second-password" })).data.recoveryCode;
  assert.equal((await away("POST", "/reset", { email: who.email, code: done.data.recoveryCode, password: "third-password" })).status, 401);
  assert.equal((await away("POST", "/reset", { email: who.email, code: renewed, password: "third-password" })).status, 200);
});

test("an earlier database gains the recovery column and keeps its accounts", async () => {
  const old = await connectPglite();
  await migrate(old);
  await old.query("alter table users drop column recovery_hash");
  await old.query("insert into users (email, name, password_hash) values ('old@example.com','Old','x')");
  await old.query("update meta set version=2");
  await migrate(old);
  assert.deepEqual(await old.query("select email, recovery_hash from users"), [{ email: "old@example.com", recovery_hash: null }]);
  await old.close();
});
