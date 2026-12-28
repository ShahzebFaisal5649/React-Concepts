// Runs the reader's component inside an isolated frame (no access to this site's storage or
// session), then checks it the way a user would: by clicking, typing and reading the page.
import * as React from "react";
import { createRoot } from "react-dom/client";
import { createPortal, flushSync } from "react-dom";
import { transform } from "sucrase";

const names = ["useState", "useEffect", "useLayoutEffect", "useRef", "useMemo", "useCallback", "useContext", "useReducer", "useId",
  "createContext", "memo", "forwardRef", "Fragment", "Component", "Suspense", "lazy"];
const host = document.getElementById("root");
const send = (message) => parent.postMessage({ source: "rc-sandbox", ...message }, "*");

let logs = [];
let run = 0;
const format = (v) => { if (typeof v === "string") return v; try { return JSON.stringify(v); } catch { return String(v); } };
for (const level of ["log", "warn", "error"]) {
  const original = console[level].bind(console);
  console[level] = (...args) => {
    const line = args.map(format).join(" ").slice(0, 400);
    if (logs.length < 200) logs.push(line);
    send({ type: "log", run, level, line });
    if (level === "log") original(...args);
  };
}

// Stops a loop that never ends. Without this the whole frame process hangs and cannot recover.
let loopStart = 0;
function __loop() {
  if (!loopStart) { loopStart = performance.now(); setTimeout(() => { loopStart = 0; }); }
  else if (performance.now() - loopStart > 1500) throw new Error("A loop ran for more than 1.5 seconds and was stopped. Check its exit condition.");
}
// Adds the guard as the first statement of every braced loop body.
function guardLoops(code) {
  const starts = /\b(?:for|while)\s*\(|\bdo\s*\{/g;
  const inserts = [];
  for (let m; (m = starts.exec(code));) {
    let i = m.index + m[0].length;
    if (!m[0].endsWith("{")) {
      for (let depth = 1; i < code.length && depth; i++) depth += code[i] === "(" ? 1 : code[i] === ")" ? -1 : 0;
      while (/\s/.test(code[i] || "")) i++;
      if (code[i] === ";" || code[i] !== "{") {
        // "while (true);" has no body to guard, so give it one.
        if (code[i] === ";") inserts.push([i, "{__loop();}", 1]);
        continue;
      }
      i++;
    }
    inserts.push([i, "__loop();", 0]);
  }
  return inserts.reverse().reduce((out, [at, text, drop]) => out.slice(0, at) + text + out.slice(at + drop), code);
}

// The exercises check where focus lands. A frame the reader has not clicked in may not take focus,
// so remember which element asked for it.
let asked = null;
const focus = HTMLElement.prototype.focus;
let checking = false;
HTMLElement.prototype.focus = function (...args) { asked = this; if (!checking) focus.apply(this, args); };

function compile(code) {
  const source = code
    .replace(/^\s*import\s[^;]*?from\s+["'][^"']*["'];?/gm, "")
    .replace(/^\s*export\s+default\s+(?=function|class)/gm, "")
    .replace(/^\s*export\s+default\s+\w+;?/gm, "")
    .replace(/^\s*export\s+/gm, "");
  const js = guardLoops(transform(source, { transforms: ["jsx"], production: true }).code);
  const factory = new Function("React", "createPortal", "__loop", ...names,
    `${js}\n;return typeof App === "function" ? App : null;`);
  const App = factory(React, createPortal, __loop, ...names.map((n) => React[n]));
  if (!App) throw new Error("Define a component called App. It is the one that gets rendered.");
  return App;
}

let root = null;
let failure = null;
const showCrash = (error) => {
  failure = error;
  queueMicrotask(() => {
    root?.unmount();
    root = null;
    const box = document.createElement("div");
    box.className = "crash";
    box.textContent = String(error?.message || error);
    host.replaceChildren(box);
  });
};
function mount(App) {
  root?.unmount();
  host.replaceChildren();
  failure = null;
  asked = null;
  logs = [];
  document.title = "Exercise preview";
  root = createRoot(host, { onUncaughtError: showCrash, onCaughtError: (e) => console.log(`Caught by a boundary: ${e.message}`) });
  flushSync(() => root.render(React.createElement(App)));
}

const tick = (ms = 30) => new Promise((r) => setTimeout(r, ms));
const find = (target) => {
  if (target.startsWith("css:")) return host.querySelectorAll(target.slice(4));
  return [...host.querySelectorAll("button, label, a, li")].filter((el) => el.textContent.trim().toLowerCase() === target.toLowerCase());
};
const one = (target, index = 0) => {
  const el = find(target)[index];
  if (!el) throw new Error(target.startsWith("css:") ? `There is no element matching "${target.slice(4)}".` : `There is no button with the text "${target}".`);
  return el;
};
const setValue = (el, value) => {
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, value);
  el.dispatchEvent(new Event("input", { bubbles: true }));
};
const page = () => host.textContent.replace(/\s+/g, " ");

async function step(s) {
  if (s.click) { one(s.click, s.index).click(); await tick(); }
  else if (s.type) { setValue(one(s.type, s.index), s.value); await tick(); }
  else if (s.wait) await tick(s.wait);
  else if (s.see !== undefined) { if (!page().includes(s.see)) throw new Error(`Expected to see "${s.see}".`); }
  else if (s.gone !== undefined) { if (page().includes(s.gone)) throw new Error(`"${s.gone}" should not be on the page.`); }
  else if (s.count) { const n = find(s.count).length; if (n !== s.n) throw new Error(`Expected ${s.n} of "${s.count.replace("css:", "")}", found ${n}.`); }
  else if (s.value !== undefined) { const v = one(s.of, s.index).value; if (v !== s.value) throw new Error(`Expected the field to hold "${s.value}", it holds "${v}".`); }
  else if (s.focused) { const el = one(s.focused); if (document.activeElement !== el && asked !== el) throw new Error("The input does not have focus."); }
  else if (s.title !== undefined) { if (document.title !== s.title) throw new Error(`Expected the document title "${s.title}", it is "${document.title}".`); }
  else if (s.logged) { const n = logs.filter((l) => l.includes(s.logged)).length; if (n !== s.n) throw new Error(`"${s.logged}" should be logged ${s.n} time(s), it was logged ${n}.`); }
  else if (s.clearLogs) logs = [];
}

addEventListener("message", async ({ data, source }) => {
  if (source !== parent || data?.source !== "rc-page" || data.type !== "run") return;
  run = data.run;
  let App;
  try { App = compile(data.code); mount(App); await tick(); if (failure) throw failure; }
  catch (e) {
    showCrash(e);
    send({ type: "result", run, error: String(e.message || e), results: [] });
    return;
  }
  const results = [];
  checking = true;
  for (const check of data.checks) {
    try {
      mount(App);
      await tick();
      for (const s of check.steps) { await step(s); if (failure) throw failure; }
      results.push({ label: check.label, pass: true });
    } catch (e) {
      results.push({ label: check.label, pass: false, why: String(e.message || e) });
    }
  }
  checking = false;
  try { mount(App); } catch (e) { showCrash(e); }
  send({ type: "result", run, results });
});
// A submit nobody prevented would reload the frame. Stop it and say why.
addEventListener("submit", (event) => {
  if (event.defaultPrevented) return;
  event.preventDefault();
  failure = new Error("The form tried to reload the page. Call event.preventDefault() in onSubmit.");
  console.log(failure.message);
});
send({ type: "ready" });
