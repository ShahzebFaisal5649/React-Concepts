import { useEffect, useRef, useState } from "react";
import { NODES, rerendered } from "./tree";

export default function RenderLab() {
  const host = useRef(null);
  const scene = useRef(null);
  const [trigger, setTrigger] = useState(null);
  const [memo, setMemo] = useState(() => new Set());
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const active = trigger ? rerendered(trigger, memo) : new Set();

  useEffect(() => {
    let cancelled = false;
    import("./scene")
      .then(({ createScene }) => {
        if (cancelled) return;
        scene.current = createScene(host.current, setTrigger);
        setReady(true);
      })
      .catch((e) => { console.warn("3D view unavailable:", e.message); setFailed(true); });
    return () => { cancelled = true; scene.current?.dispose(); scene.current = null; };
  }, []);

  useEffect(() => { scene.current?.update(active, memo); });

  const toggleMemo = (id) => {
    const next = new Set(memo);
    if (!next.delete(id)) next.add(id);
    setMemo(next);
  };

  return (
    <section className="lab" aria-labelledby="lab-title">
      <div className="lab-head">
        <h2 id="lab-title">Render lab: what re-renders?</h2>
        <p>Change state on a component and see which ones React renders again. Wrap some in React.memo and try once more.</p>
      </div>
      {!failed && <div className="lab-stage" ref={host} data-ready={ready} />}
      <div className="lab-controls">
        <p className="lab-result" aria-live="polite">
          {!trigger ? "Pick a component: click a block or use the list." : (
            <><strong>{active.size} of {NODES.length}</strong> render after {trigger === "context" ? "the theme context value changes" : <>state changes in <code>{trigger}</code></>}.</>
          )}
        </p>
        <button className="demo-btn" onClick={() => setTrigger("context")}>Change theme context</button>
        <button className="ghost-btn" onClick={() => { setTrigger(null); setMemo(new Set()); }}>Reset</button>
      </div>
      <ul className="lab-list">
        {NODES.map((n) => (
          <li key={n.id} style={{ paddingLeft: n.depth * 20 }} className={active.has(n.id) ? "on" : ""}>
            <button className="lab-node" onClick={() => setTrigger(n.id)} aria-label={`Set state in ${n.id}`}>
              <code>{n.id}</code>{n.consumes && <small>reads context</small>}{active.has(n.id) && <small>renders</small>}
            </button>
            {n.parent && <label><input type="checkbox" checked={memo.has(n.id)} onChange={() => toggleMemo(n.id)} /> memo</label>}
          </li>
        ))}
      </ul>
    </section>
  );
}
