import { useMemo, useState } from "react";
import { NODES, explain } from "./tree";
import Scene3D from "../components/Scene3D";

const loadScene = () => import("./scene");
const start = { trigger: null, memo: new Set(), unstable: new Set(), counts: {}, commit: 0, history: [] };

export default function RenderLab() {
  const [lab, setLab] = useState(start);
  const { trigger, memo, unstable, counts, commit, history } = lab;
  const why = useMemo(() => explain(trigger, memo, unstable), [trigger, memo, unstable]);
  const active = useMemo(() => new Set(why.keys()), [why]);
  const data = useMemo(() => ({ active, memo, counts, commit }), [active, memo, counts, commit]);

  // One state change is one commit: count it and remember it.
  const fire = (next) => setLab((l) => {
    const rendered = explain(next, l.memo, l.unstable);
    const tally = { ...l.counts };
    rendered.forEach((_, id) => { tally[id] = (tally[id] || 0) + 1; });
    const n = l.commit + 1;
    return { ...l, trigger: next, counts: tally, commit: n, history: [{ n, trigger: next, size: rendered.size }, ...l.history].slice(0, 8) };
  });
  const toggle = (key, id) => setLab((l) => {
    const next = new Set(l[key]);
    if (!next.delete(id)) next.add(id);
    return { ...l, [key]: next, trigger: null };
  });
  const optimal = () => setLab((l) => ({ ...l, trigger: null, memo: new Set(NODES.filter((n) => n.parent).map((n) => n.id)), unstable: new Set() }));

  return (
    <div className="lab">
      <div className="lab-main">
        <Scene3D
          className="lab-stage" load={loadScene} data={data} onEvent={fire}
          label="3D view of the component tree. The list beside it holds the same controls and results."
          fallback={<p>The 3D view needs WebGL. The list of components works the same way.</p>}
        />
        <p className="lab-hint">Click a block to set state in it. Drag sideways to turn the board. A blue case marks React.memo.</p>
        <div className="lab-controls">
          <p className="lab-result" aria-live="polite">
            {!trigger ? "Pick a component to change its state." : (
              <><strong>{active.size} of {NODES.length}</strong> render after {trigger === "context" ? "the theme context value changes" : <>state changes in <code>{trigger}</code></>}.</>
            )}
          </p>
          <button className="btn" onClick={() => fire("context")}>Change theme context</button>
          <button className="btn ghost" onClick={optimal}>Memo every child</button>
          <button className="btn ghost" onClick={() => setLab(start)}>Reset</button>
        </div>
        {history.length > 0 && (
          <ol className="lab-history" aria-label="Recent commits, newest first">
            {history.map((h) => (
              <li key={h.n}><b>#{h.n}</b> {h.trigger === "context" ? "context" : h.trigger}<span>{h.size} rendered</span></li>
            ))}
          </ol>
        )}
      </div>
      <ul className="lab-list">
        {NODES.map((n) => (
          <li key={n.id} style={{ "--depth": n.depth }} className={active.has(n.id) ? "on" : ""}>
            <button className="lab-node" onClick={() => fire(n.id)} aria-label={`Set state in ${n.id}`}>
              <code>{n.id}</code>
              {n.consumes && <small>reads context</small>}
              {counts[n.id] > 0 && <small>×{counts[n.id]}</small>}
              {why.has(n.id) && <span className="lab-why">Renders because {why.get(n.id)}.</span>}
            </button>
            {n.parent && (
              <span className="lab-toggles">
                <label><input type="checkbox" checked={memo.has(n.id)} onChange={() => toggle("memo", n.id)} /> memo</label>
                <label title="The parent creates a new function for this prop on every render">
                  <input type="checkbox" checked={unstable.has(n.id)} onChange={() => toggle("unstable", n.id)} /> new fn prop
                </label>
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
