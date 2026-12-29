// Plain functions behind the Review and Plan pages, kept free of React so they can be tested.
export const DAY = 86400000;

// Local calendar day as YYYY-MM-DD.
export const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const fromKey = (key) => { const [y, m, d] = key.split("-").map(Number); return new Date(y, m - 1, d); };
export const addDays = (date, n) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);

export const GRADES = [["again", "Again"], ["hard", "Hard"], ["good", "Good"], ["easy", "Easy"]];

// Spaced repetition in the style of SM-2: each good answer roughly multiplies the gap by the card's
// ease, a miss brings the card back in ten minutes and makes later gaps grow more slowly.
export function schedule(card = {}, grade, now = Date.now()) {
  const prev = card.interval || 0;
  let ease = card.ease || 2.5, interval, reps = (card.reps || 0) + 1;
  if (grade === "again") { interval = 0; reps = 0; ease = Math.max(1.3, ease - 0.2); }
  else if (grade === "hard") { interval = Math.max(1, Math.round(prev * 1.2)); ease = Math.max(1.3, ease - 0.15); }
  else if (grade === "good") interval = prev < 1 ? 1 : prev < 3 ? 3 : Math.round(prev * ease);
  else { interval = prev < 1 ? 4 : Math.round(prev * ease * 1.3); ease += 0.15; }
  interval = Math.min(interval, 365);
  return { reps, interval, ease: Math.round(ease * 100) / 100, due: interval ? addDays(new Date(now), interval).getTime() : now + 600000, seen: new Date(now).toISOString() };
}
export const gapLabel = (next) => (!next.interval ? "10 min" : next.interval === 1 ? "1 day" : next.interval < 31 ? `${next.interval} days` : `${Math.round(next.interval / 30)} months`);

// Spreads the topics still to learn over the chosen weekdays.
export function buildPlan({ parts, perDay, weekdays, start }, topics, groups, learned, doneToday = 0) {
  const wanted = topics.filter((t) => parts.includes(groups.indexOf(t.group) + 1));
  const left = wanted.filter((t) => !learned[t.id]);
  const days = [];
  if (weekdays.length && perDay > 0) {
    let date = fromKey(start);
    for (let i = 0; i < left.length; date = addDays(date, 1)) {
      if (!weekdays.includes(date.getDay())) continue;
      const size = dayKey(date) === start ? Math.max(0, perDay - doneToday) : perDay;
      if (!size) continue;
      days.push({ date: dayKey(date), items: left.slice(i, i + size) });
      i += size;
    }
  }
  return { total: wanted.length, done: wanted.length - left.length, left: left.length, days, finish: days.at(-1)?.date || null };
}

// A calendar file with one all-day entry per study day.
export function toIcs(days, stamp = new Date()) {
  const esc = (s) => s.replace(/\\/g, "\\\\").replace(/[;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");
  const fold = (line) => line.match(/.{1,70}/g).join("\r\n ");
  const at = stamp.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const events = days.flatMap(({ date, items }) => [
    "BEGIN:VEVENT", `UID:${date}@react-concepts`, `DTSTAMP:${at}`,
    `DTSTART;VALUE=DATE:${date.replace(/-/g, "")}`, `DTEND;VALUE=DATE:${dayKey(addDays(fromKey(date), 1)).replace(/-/g, "")}`,
    fold(`SUMMARY:${esc(`React: ${items.length} ${items.length === 1 ? "topic" : "topics"}`)}`),
    fold(`DESCRIPTION:${esc(items.map((t) => t.title).join("\n"))}`), "END:VEVENT",
  ]);
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//React Concepts//Study plan//EN", ...events, "END:VCALENDAR", ""].join("\r\n");
}

// Shared playground links carry the code, compressed, in the address itself.
const toBase64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromBase64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const through = (bytes, stream) => new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer().then((b) => new Uint8Array(b));
export const packCode = async (code) => toBase64(await through(new TextEncoder().encode(code), new CompressionStream("deflate-raw")));
export async function unpackCode(packed) {
  const code = new TextDecoder().decode(await through(fromBase64(packed), new DecompressionStream("deflate-raw")));
  return code.slice(0, 12000);
}

export function download(name, text, type = "text/plain") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
