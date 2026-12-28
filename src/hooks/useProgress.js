import { useSyncExternalStore } from "react";

// Topics the reader has marked as learned, shared by every component and saved in localStorage.
const KEY = "learned_topics";
const listeners = new Set();
let value;
function read() {
  if (value) return value;
  try { value = JSON.parse(localStorage.getItem(KEY)) || []; } catch { value = []; }
  return value;
}
function toggle(id) {
  value = read().includes(id) ? read().filter((x) => x !== id) : [...read(), id];
  try { localStorage.setItem(KEY, JSON.stringify(value)); } catch { /* storage may be blocked */ }
  listeners.forEach((l) => l());
}
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };

export function useProgress() {
  return [useSyncExternalStore(subscribe, read), toggle];
}
