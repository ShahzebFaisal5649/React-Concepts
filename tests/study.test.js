import test from "node:test";
import assert from "node:assert/strict";
import { buildPlan, packCode, schedule, toIcs, unpackCode } from "../src/lib/study.js";
import { explain } from "../src/lab/tree.js";

const now = new Date(2026, 0, 5, 9).getTime(); // a Monday

test("review gaps grow with good answers and collapse after a miss", () => {
  const one = schedule({}, "good", now);
  const two = schedule(one, "good", now);
  const three = schedule(two, "good", now);
  assert.deepEqual([one.interval, two.interval, three.interval], [1, 3, 8]);
  const missed = schedule(three, "again", now);
  assert.equal(missed.interval, 0);
  assert.equal(missed.due, now + 600000);
  assert.ok(missed.ease < three.ease);
});

test("a study plan fills only the chosen weekdays and skips learned topics", () => {
  const topics = [1, 2, 3, 4, 5].map((n) => ({ id: `t${n}`, title: `Topic ${n}`, group: "g1" }));
  const plan = buildPlan({ parts: [1], perDay: 2, weekdays: [1, 3], start: "2026-01-05" }, topics, ["g1"], { t1: "x" });
  assert.deepEqual(plan.days.map((d) => d.date), ["2026-01-05", "2026-01-07"]);
  assert.equal(plan.done, 1);
  assert.equal(plan.finish, "2026-01-07");
  assert.equal(buildPlan({ parts: [1], perDay: 2, weekdays: [], start: "2026-01-05" }, topics, ["g1"], {}).days.length, 0);
  const ics = toIcs(plan.days, new Date(now));
  assert.equal(ics.match(/BEGIN:VEVENT/g).length, 2);
  assert.match(ics, /DTSTART;VALUE=DATE:20260105\r\nDTEND;VALUE=DATE:20260106/);
});

test("shared code survives the round trip through a link", async () => {
  const code = "function App() { return <p>héllo ✓</p>; }\n".repeat(20);
  const packed = await packCode(code);
  assert.match(packed, /^[A-Za-z0-9_-]+$/);
  assert.equal(await unpackCode(packed), code);
});

test("memo stops a render until a new function prop defeats it", () => {
  assert.equal(explain("TopicPage", new Set()).size, 3);
  assert.equal(explain("App", new Set(["Header", "Sidebar", "TopicPage"])).size, 1);
  assert.equal(explain("App", new Set(["Sidebar"]), new Set(["Sidebar"])).size, 10);
});
