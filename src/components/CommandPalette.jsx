import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { topics } from "../data/topics";
import { exercises } from "../data/exercises";
import { ThemeContext } from "../context/ThemeContext";
import { NAV } from "./Header";

const pages = [["/", "Home"], ...NAV.slice(1), ["/sheet", "Revision sheet"], ["/settings", "Account settings"]];

export default function CommandPalette({ open, onClose }) {
  const dialog = useRef(null);
  const list = useRef(null);
  const navigate = useNavigate();
  const { toggleTheme } = useContext(ThemeContext);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);

  const all = useMemo(() => [
    ...pages.map(([to, label]) => ({ kind: "Page", label, to, text: label })),
    { kind: "Action", label: "Switch light or dark theme", run: toggleTheme, text: "theme dark light mode" },
    ...exercises.map((e) => ({ kind: "Exercise", label: e.title, to: `/practice/${e.id}`, text: `${e.title} ${e.brief}` })),
    ...topics.map((t) => ({ kind: "Topic", label: t.title, to: `/topic/${t.id}`, text: `${t.title} ${t.summary} ${t.howItWorks}` })),
  ], [toggleTheme]);

  const results = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return all.slice(0, 12);
    return all
      .map((item) => {
        const label = item.label.toLowerCase(), text = item.text.toLowerCase();
        if (!words.every((w) => text.includes(w) || label.includes(w))) return null;
        return { item, score: words.reduce((s, w) => s + (label.includes(w) ? 3 : 1) + (label.startsWith(w) ? 1 : 0), 0) };
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score)
      .slice(0, 12)
      .map((r) => r.item);
  }, [query, all]);

  useEffect(() => {
    const d = dialog.current;
    if (open && !d.open) { setQuery(""); setIndex(0); d.showModal(); }
    if (!open && d.open) d.close();
  }, [open]);
  useEffect(() => { setIndex(0); }, [query]);
  useEffect(() => { list.current?.children[index]?.scrollIntoView({ block: "nearest" }); }, [index]);

  const choose = (item) => {
    if (!item) return;
    onClose();
    if (item.run) item.run();
    else navigate(item.to);
  };
  const onKey = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (results.length) setIndex((i) => (i + (e.key === "ArrowDown" ? 1 : results.length - 1)) % results.length);
    } else if (e.key === "Enter") { e.preventDefault(); choose(results[index]); }
  };

  return (
    <dialog ref={dialog} className="palette" aria-label="Search" onClose={onClose} onClick={(e) => e.target === dialog.current && onClose()}>
      <input
        autoFocus value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={onKey}
        placeholder="Search topics, exercises and pages" aria-label="Search topics, exercises and pages"
        role="combobox" aria-expanded="true" aria-controls="palette-list" aria-activedescendant={results[index] ? `pal-${index}` : undefined}
      />
      <ul id="palette-list" role="listbox" ref={list}>
        {results.map((item, i) => (
          <li key={item.kind + item.label} id={`pal-${i}`} role="option" aria-selected={i === index} onPointerMove={() => setIndex(i)} onClick={() => choose(item)}>
            <span>{item.label}</span><small>{item.kind}</small>
          </li>
        ))}
      </ul>
      {!results.length && <p className="palette-empty">Nothing matches “{query}”. Try a hook name or a word such as “storage”.</p>}
    </dialog>
  );
}
