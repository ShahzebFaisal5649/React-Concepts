import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { exercises } from "../data/exercises";
import { saveCode, setMark, useLearner } from "../store/learner";
import { toast } from "../store/toast";

const SANDBOX = `${import.meta.env.BASE_URL}sandbox.html`;

function Workbench({ exercise }) {
  const saved = useLearner((s) => s.data.code[exercise.id]?.code);
  const solved = useLearner((s) => !!s.data.solved[exercise.id]);
  const [draft, setDraft] = useState(null);
  const [results, setResults] = useState(null);
  const [error, setError] = useState("");
  const [logs, setLogs] = useState([]);
  const [running, setRunning] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [frameKey, setFrameKey] = useState(0);
  const [ready, setReady] = useState(false);
  const frame = useRef(null);
  const run = useRef(0);
  const timer = useRef(0);
  const pending = useRef(false);
  const first = useRef(null);
  const code = draft ?? saved ?? exercise.starter;
  const latest = useRef(code);
  latest.current = code;

  const execute = useCallback((checks) => {
    run.current += 1;
    setRunning(true);
    setError("");
    setLogs([]);
    setResults(null);
    frame.current.contentWindow.postMessage({ source: "rc-page", type: "run", run: run.current, code: latest.current, checks }, "*");
    clearTimeout(timer.current);
    // A loop that never ends freezes only the frame, so it is thrown away and replaced.
    timer.current = setTimeout(() => {
      setRunning(false);
      setError("Your code did not finish within 6 seconds. Look for a loop that never ends or a state update during render.");
      setReady(false);
      setFrameKey((k) => k + 1);
    }, 6000);
  }, []);

  useEffect(() => {
    const onMessage = ({ data, source }) => {
      if (source !== frame.current?.contentWindow || data?.source !== "rc-sandbox") return;
      if (data.type === "ready") {
        setReady(true);
        if (pending.current) { pending.current = false; execute(exercise.checks); }
        // Show the component straight away. Only the first frame: a replaced frame means the code hung.
        else if (frame.current === first.current) execute([]);
      }
      if (data.run !== run.current) return;
      if (data.type === "log") setLogs((l) => [...l, { level: data.level, line: data.line }].slice(-40));
      if (data.type === "result") {
        clearTimeout(timer.current);
        setRunning(false);
        setError(data.error || "");
        setResults(data.results);
        setLogs([]);
        if (data.results.length && data.results.every((r) => r.pass)) {
          setMark("solved", exercise.id, true);
          toast("All checks pass. Exercise solved.", "ok");
        }
      }
    };
    window.addEventListener("message", onMessage);
    return () => { window.removeEventListener("message", onMessage); clearTimeout(timer.current); };
  }, [exercise, execute]);

  // Save the draft shortly after typing stops.
  useEffect(() => {
    if (draft === null) return;
    const id = setTimeout(() => saveCode(exercise.id, draft), 800);
    return () => clearTimeout(id);
  }, [draft, exercise.id]);
  useEffect(() => () => { if (latest.current !== exercise.starter) saveCode(exercise.id, latest.current); }, [exercise]);

  const check = () => {
    if (latest.current !== exercise.starter) saveCode(exercise.id, latest.current);
    if (ready) execute(exercise.checks);
    else { pending.current = true; setRunning(true); }
  };
  const onKey = (e) => {
    const area = e.target;
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); check(); return; }
    if (e.key === "Escape") { area.blur(); return; }
    if (e.key === "Tab" && !e.shiftKey) {
      e.preventDefault();
      area.setRangeText("  ", area.selectionStart, area.selectionEnd, "end");
      setDraft(area.value);
    }
    if (e.key === "Enter") {
      e.preventDefault();
      const before = area.value.slice(0, area.selectionStart);
      const line = before.slice(before.lastIndexOf("\n") + 1);
      const indent = line.match(/^\s*/)[0] + (/[{([>]\s*$/.test(line) && !/\/>\s*$|<\/\w+>\s*$/.test(line) ? "  " : "");
      area.setRangeText(`\n${indent}`, area.selectionStart, area.selectionEnd, "end");
      setDraft(area.value);
    }
  };
  const passed = results?.filter((r) => r.pass).length ?? 0;
  const lines = code.split("\n").length;

  return (
    <div className="workbench">
      <section className="brief">
        <Link className="text-link" to="/practice">All exercises</Link>
        <h1>{exercise.title}</h1>
        <p>{exercise.brief}</p>
        <ul>{exercise.tasks.map((t) => <li key={t}>{t}</li>)}</ul>
        <p className="meta">{exercise.level}, about {exercise.minutes} minutes. {solved && <b className="ok-text">Solved.</b>} <Link to={`/topic/${exercise.topicId}`}>Read the topic</Link></p>
      </section>

      <section className="editor" aria-label="Code editor">
        <div className="bar">
          <span>App.jsx</span>
          <button className="btn small line" onClick={() => { setDraft(exercise.starter); saveCode(exercise.id, exercise.starter); setResults(null); setError(""); }}>Reset</button>
          <button className="btn small line" aria-expanded={showSolution} onClick={() => setShowSolution((s) => !s)}>{showSolution ? "Hide solution" : "Solution"}</button>
          <button className="btn small amber" onClick={check} disabled={running}>{running ? "Running" : "Run checks"}</button>
        </div>
        <div className="code-area">
          <pre className="gutter" aria-hidden="true">{Array.from({ length: lines }, (_, i) => i + 1).join("\n")}</pre>
          <textarea
            value={code} rows={Math.max(lines, 14)} spellCheck="false" autoCapitalize="off" autoCorrect="off" wrap="off"
            aria-label="Your component code. Press Control and Enter to run. Press Escape to leave the editor."
            onChange={(e) => setDraft(e.target.value)} onKeyDown={onKey}
          />
        </div>
        <p className="hint">Ctrl + Enter runs the checks. Hooks are already in scope, so no imports are needed.</p>
        {showSolution && <pre className="solution"><code>{exercise.solution}</code></pre>}
      </section>

      <section className="output" aria-label="Result">
        <div className="preview">
          <iframe key={frameKey} ref={(el) => { frame.current = el; first.current ||= el; }} title="Preview of your component" src={SANDBOX} sandbox="allow-scripts allow-forms" />
        </div>
        <div className="report" aria-live="polite">
          {error && <p className="crash">{error}</p>}
          {!results?.length && !error && <p className="meta">{running ? "Running your component." : "Press “Run checks” to have your component tested."}</p>}
          {results?.length > 0 && (
            <>
              <h2>{passed} of {results.length} checks pass</h2>
              <ul className="checks">
                {results.map((r) => <li key={r.label} className={r.pass ? "pass" : "fail"}>{r.label}{!r.pass && <small>{r.why}</small>}</li>)}
              </ul>
              {passed === results.length && (() => {
                const next = exercises[exercises.indexOf(exercise) + 1];
                return next ? <Link className="btn" to={`/practice/${next.id}`}>Next: {next.title}</Link> : <Link className="btn" to="/progress">See your progress</Link>;
              })()}
            </>
          )}
          {logs.length > 0 && <pre className="console">{logs.map((l, i) => <span key={i} className={l.level}>{l.line}{"\n"}</span>)}</pre>}
        </div>
      </section>
    </div>
  );
}

export default function ExercisePage() {
  const { id } = useParams();
  const exercise = exercises.find((e) => e.id === id);
  if (!exercise) return <div className="page empty"><h1>No such exercise</h1><Link className="btn" to="/practice">See all exercises</Link></div>;
  return <Workbench key={id} exercise={exercise} />;
}
