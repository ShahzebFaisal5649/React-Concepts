import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import CodeEditor from "../components/CodeEditor";
import { templates } from "../data/templates";
import { download, packCode, unpackCode } from "../lib/study";
import { removeState, saveState, uid, useLearner } from "../store/learner";
import { toast } from "../store/toast";

const SANDBOX = `${import.meta.env.BASE_URL}sandbox.html`;
const DRAFT = "rc_playground_draft";
const LIMIT = 12000;

// The reader's code runs in an isolated frame that cannot reach this site's storage or session.
function useSandbox(codeRef) {
  const frame = useRef(null);
  const run = useRef(0);
  const ready = useRef(false);
  const wanted = useRef(false);
  const timer = useRef(0);
  const [frameKey, setFrameKey] = useState(0);
  const [logs, setLogs] = useState([]);
  const [error, setError] = useState("");

  const execute = useCallback(() => {
    if (!ready.current) { wanted.current = true; return; }
    run.current += 1;
    setError("");
    setLogs([]);
    frame.current.contentWindow.postMessage({ source: "rc-page", type: "run", run: run.current, code: codeRef.current, checks: [] }, "*");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setError("Your code did not finish within 6 seconds. Look for a loop that never ends or a state update during render.");
      ready.current = false;
      setFrameKey((k) => k + 1);
    }, 6000);
  }, [codeRef]);

  useEffect(() => {
    const onMessage = ({ data, source }) => {
      if (source !== frame.current?.contentWindow || data?.source !== "rc-sandbox") return;
      if (data.type === "ready") {
        ready.current = true;
        if (wanted.current) { wanted.current = false; execute(); }
      }
      if (data.run !== run.current) return;
      if (data.type === "log") setLogs((l) => [...l, { level: data.level, line: data.line }].slice(-60));
      if (data.type === "result") { clearTimeout(timer.current); setError(data.error || ""); }
    };
    window.addEventListener("message", onMessage);
    return () => { window.removeEventListener("message", onMessage); clearTimeout(timer.current); };
  }, [execute]);

  return { frame, frameKey, logs, error, execute };
}

// Each snippet gets a fresh editor and frame.
export default function PlaygroundPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  return <Playground key={id || params.get("code") || "scratch"} />;
}

function Playground() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const shared = params.get("code");
  const saved = useLearner((s) => s.data.playground);
  const user = useLearner((s) => s.user);
  const navigate = useNavigate();
  const current = id ? saved[id] : null;
  const [draft, setDraft] = useState(null);
  const [name, setName] = useState(null);
  const [notice, setNotice] = useState("");
  const scratch = () => { try { return localStorage.getItem(DRAFT); } catch { return null; } };
  const code = draft ?? current?.code ?? (shared ? "" : scratch() ?? templates[0].code);
  const title = name ?? current?.name ?? "Untitled";
  const latest = useRef(code);
  latest.current = code;
  const { frame, frameKey, logs, error, execute } = useSandbox(latest);
  const autoRan = useRef(false);

  // Your own code is run straight away. Code from a link waits until you have read it.
  useEffect(() => {
    if (autoRan.current || shared || (id && !current)) return;
    autoRan.current = true;
    execute();
  }, [shared, id, current, execute]);

  useEffect(() => {
    if (!shared) return;
    unpackCode(shared)
      .then((text) => { setDraft(text); setName("Shared snippet"); setNotice("This code came from a link. Read it, then press Run."); })
      .catch(() => { setDraft(templates[0].code); setNotice("That link is damaged, so here is a blank component instead."); });
  }, [shared]);

  useEffect(() => {
    if (draft === null || id || shared) return;
    const t = setTimeout(() => { try { localStorage.setItem(DRAFT, draft); } catch { /* storage blocked */ } }, 500);
    return () => clearTimeout(t);
  }, [draft, id, shared]);

  const save = () => {
    if (code.length > LIMIT) { toast(`That is over ${LIMIT} characters, too long to save.`, "bad"); return; }
    if (!id && Object.keys(saved).length >= 40) { toast("You have 40 saved snippets. Delete one first.", "bad"); return; }
    const target = id && current ? id : `p-${uid()}`;
    saveState("playground", target, { name: title.trim().slice(0, 60) || "Untitled", code, updatedAt: new Date().toISOString() });
    toast(user ? "Saved to your account." : "Saved on this device.", "ok");
    if (target !== id) navigate(`/playground/${target}`, { replace: true });
  };
  const share = async () => {
    const link = `${location.origin}${location.pathname}#/playground?code=${await packCode(code)}`;
    try { await navigator.clipboard.writeText(link); toast("Link copied. The code travels inside the link.", "ok"); }
    catch { window.prompt("Copy this link", link); }
  };
  const load = (t) => { setDraft(t.code); setName(t.title); latest.current = t.code; if (id || shared) { try { localStorage.setItem(DRAFT, t.code); } catch { /* storage blocked */ } navigate("/playground"); } else execute(); };
  const list = Object.entries(saved).sort((a, b) => (b[1].updatedAt || "").localeCompare(a[1].updatedAt || ""));

  if (id && !current) {
    return <div className="page empty"><h1>That snippet is not here</h1><p>It may have been deleted, or saved on another device.</p><button className="btn" onClick={() => navigate("/playground")}>Open a new one</button></div>;
  }

  return (
    <div className="workbench">
      <section className="brief">
        <h1>Playground</h1>
        <p>Write any component called App, run it, and watch the console. Save it, send it as a link or take the file with you.</p>
        <div className="chips" role="group" aria-label="Templates">
          {templates.map((t) => <button key={t.id} className="chip" onClick={() => load(t)}>{t.title}</button>)}
        </div>
      </section>
      <section className="editor" aria-label="Code editor">
        <div className="bar">
          <input className="name-input" aria-label="Snippet name" value={title} maxLength="60" onChange={(e) => setName(e.target.value)} />
          <button className="btn small line" onClick={save}>Save</button>
          <button className="btn small line" onClick={share}>Copy link</button>
          <button className="btn small line" onClick={() => download("App.jsx", code)}>Download</button>
          <button className="btn small amber" onClick={() => { setNotice(""); execute(); }}>Run</button>
        </div>
        <CodeEditor code={code} onChange={setDraft} onRun={execute} />
        <p className="hint">Ctrl + Enter runs. Hooks, memo and createPortal are in scope.</p>
      </section>
      <section className="output" aria-label="Result">
        {notice && <p className="notice" role="status">{notice}</p>}
        <div className="preview"><iframe key={frameKey} ref={frame} title="Preview of your component" src={SANDBOX} sandbox="allow-scripts allow-forms" /></div>
        <div aria-live="polite">{error && <p className="crash">{error}</p>}</div>
        <h2 className="sub">Console</h2>
        <pre className="console">{logs.length ? logs.map((l, i) => <span key={i} className={l.level}>{l.line}{"\n"}</span>) : "Nothing logged yet."}</pre>
        <h2 className="sub">Saved snippets</h2>
        {!list.length && <p className="meta">Nothing saved yet. Press Save to keep what is in the editor.</p>}
        <ul className="row-list">
          {list.map(([key, s]) => (
            <li key={key}>
              <button className="row-btn" aria-current={key === id} onClick={() => navigate(`/playground/${key}`)}><b>{s.name}</b><span>{new Date(s.updatedAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</span></button>
              <button className="text-link danger" aria-label={`Delete ${s.name}`} onClick={() => { if (window.confirm(`Delete “${s.name}”?`)) { removeState("playground", key); if (key === id) navigate("/playground"); } }}>Delete</button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
