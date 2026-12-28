import { useSyncExternalStore } from "react";

let list = [];
let next = 0;
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());

export function toast(message, tone = "info") {
  const id = ++next;
  list = [...list.filter((t) => t.message !== message), { id, message, tone }].slice(-3);
  emit();
  setTimeout(() => { list = list.filter((t) => t.id !== id); emit(); }, 4200);
}
export const useToasts = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => list);
