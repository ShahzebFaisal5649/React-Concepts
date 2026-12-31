// Who is signed in and what they have saved. Signed out, everything is kept in this browser.
// Signed in, it is kept in the account and never written to the browser, so the next person
// on a shared computer cannot read it.
import { useSyncExternalStore } from "react";
import { api, UNAVAILABLE } from "./api";
import { toast } from "./toast";

const KEY = "rc_data_v1";
const empty = () => ({ learned: {}, bookmark: {}, solved: {}, notes: {}, attempts: [], code: {}, review: {}, plan: {}, playground: {} });
const parse = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
export const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

// Reads device data, bringing across what earlier versions of this site saved.
function loadDevice() {
  const saved = parse(KEY);
  if (saved) return { ...empty(), ...saved };
  const data = empty();
  const now = new Date().toISOString();
  for (const id of parse("learned_topics") || []) data.learned[id] = now;
  for (const n of parse("student_notes") || []) {
    if (!n?.text) continue;
    const at = new Date(Number(n.id) || Date.now()).toISOString();
    data.notes[`old-${n.id}`] = { id: `old-${n.id}`, topicId: n.topicId || "reconciliation", body: String(n.text).slice(0, 4000), createdAt: at, updatedAt: at };
  }
  return data;
}
const isEmpty = (d) => !d.attempts.length && ["learned", "bookmark", "solved", "notes", "code", "review", "plan", "playground"].every((k) => !Object.keys(d[k]).length);

let state = { loading: true, user: null, accounts: true, data: loadDevice() };
const listeners = new Set();
const set = (patch) => { state = { ...state, ...patch }; listeners.forEach((l) => l()); };
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };
export const useLearner = (select) => useSyncExternalStore(subscribe, () => select(state));
export const getLearner = () => state;

function writeDevice(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
    localStorage.removeItem("learned_topics");
    localStorage.removeItem("student_notes");
  } catch {
    toast("This browser is blocking storage, so changes will be lost on reload.", "bad");
  }
}
const clearDevice = () => {
  try { [KEY, "learned_topics", "student_notes", "student_logged_in"].forEach((k) => localStorage.removeItem(k)); } catch { /* storage blocked */ }
};

async function signedIn(user) {
  const device = state.user ? empty() : loadDevice();
  let data;
  if (isEmpty(device)) data = await api("GET", "/data");
  else {
    data = await api("POST", "/import", device);
    toast("What you saved on this device is now in your account.", "ok");
  }
  clearDevice();
  set({ user, loading: false, accounts: true, data });
}

export async function init() {
  try {
    const res = await api("GET", "/me");
    if (res.user) await signedIn(res.user);
    else set({ loading: false, accounts: res.accounts !== false });
  } catch (e) {
    set({ loading: false, accounts: e.status !== 503 });
    if (e.message !== UNAVAILABLE) console.warn(e.message);
  }
}

export async function authenticate(mode, form) {
  try {
    const path = { signup: "/signup", signin: "/signin", reset: "/reset" }[mode];
    const { user, recoveryCode } = await api("POST", path, form);
    // Held in memory only, until the person says they have saved it. Set first, so it shows even if loading fails.
    if (recoveryCode) set({ recoveryCode });
    await signedIn(user);
    return user;
  } catch (e) {
    if (e.status === 503) set({ accounts: false });
    throw e;
  }
}

const signedOutState = () => { clearDevice(); set({ user: null, data: empty(), recoveryCode: null }); };
export async function signOut() {
  try { await api("POST", "/signout"); } catch (e) { toast(e.message, "bad"); return; }
  signedOutState();
  toast("Signed out.");
}
export async function updateName(name) {
  const { user } = await api("PATCH", "/account", { name });
  set({ user });
}
export const changePassword = (current, password) => api("POST", "/account/password", { current, password });
export async function renewRecoveryCode(password) {
  const { recoveryCode } = await api("POST", "/account/recovery", { password });
  set({ recoveryCode, user: { ...state.user, recovery: true } });
}
export const dismissRecoveryCode = () => set({ recoveryCode: null });
export async function deleteAccount(password) {
  await api("DELETE", "/account", { password });
  signedOutState();
}

// Applies a change at once, then sends it to the account (or keeps it on this device).
function commit(change, send) {
  const data = { ...state.data, ...change(state.data) };
  set({ data });
  if (!state.user) { writeDevice(data); return; }
  send().catch(async (e) => {
    if (e.status === 401) {
      set({ user: null, data: loadDevice() });
      toast("Your session ended. Sign in again to keep saving to your account.", "bad");
      return;
    }
    toast(`Not saved: ${e.message}`, "bad");
    try { set({ data: await api("GET", "/data") }); } catch { /* still offline */ }
  });
}
const without = (object, key) => { const copy = { ...object }; delete copy[key]; return copy; };

export function setMark(kind, id, on = !state.data[kind][id]) {
  if (!!state.data[kind][id] === on) return;
  commit((d) => ({ [kind]: on ? { ...d[kind], [id]: new Date().toISOString() } : without(d[kind], id) }),
    () => api("PUT", "/marks", { kind, id, on }));
}
export function saveNote({ id = uid(), topicId, body }) {
  const now = new Date().toISOString();
  const note = { id, topicId, body: body.trim().slice(0, 4000), createdAt: state.data.notes[id]?.createdAt || now, updatedAt: now };
  commit((d) => ({ notes: { ...d.notes, [id]: note } }), () => api("PUT", `/notes/${id}`, note));
}
export const deleteNote = (id) => commit((d) => ({ notes: without(d.notes, id) }), () => api("DELETE", `/notes/${id}`));
export function addAttempt(mode, score, total) {
  const attempt = { id: uid(), mode, score, total, at: new Date().toISOString() };
  commit((d) => ({ attempts: [...d.attempts, attempt].slice(-300) }), () => api("POST", "/attempts", attempt));
}
export function saveCode(id, code) {
  if (state.data.code[id]?.code === code) return;
  commit((d) => ({ code: { ...d.code, [id]: { code, updatedAt: new Date().toISOString() } } }), () => api("PUT", `/snippets/${id}`, { code }));
}

// Review cards, the study plan and saved playgrounds.
export function saveState(kind, id, value) {
  commit((d) => ({ [kind]: { ...d[kind], [id]: value } }), () => api("PUT", `/states/${kind}/${id}`, { value }));
}
export function removeState(kind, id) {
  commit((d) => ({ [kind]: without(d[kind], id) }), () => api("DELETE", `/states/${kind}/${id}`));
}

// Consecutive days, ending today or yesterday, with something saved.
export function streakOf(data, today = new Date()) {
  const dayKey = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  const stamps = [...Object.values(data.learned), ...Object.values(data.solved), ...Object.values(data.notes).map((n) => n.updatedAt), ...data.attempts.map((a) => a.at), ...Object.values(data.review || {}).map((c) => c.seen).filter(Boolean)];
  const days = new Set(stamps.map((s) => dayKey(new Date(s))));
  const cursor = new Date(today);
  if (!days.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let n = 0;
  while (days.has(dayKey(cursor))) { n++; cursor.setDate(cursor.getDate() - 1); }
  return n;
}
