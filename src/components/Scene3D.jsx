import { useEffect, useRef, useState } from "react";

// Loads a 3D view only when it is close to the screen, and shows the fallback without WebGL.
// `load` must be a stable function returning a module with a `create(host, events)` export.
export default function Scene3D({ load, data, onEvent, fallback, className = "", label, control }) {
  const host = useRef(null);
  const view = useRef(null);
  const latest = useRef({ data, onEvent });
  const [status, setStatus] = useState("waiting");
  latest.current = { data, onEvent };

  useEffect(() => {
    let cancelled = false;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      load()
        .then(({ create }) => {
          if (cancelled) return;
          view.current = create(host.current, (event) => latest.current.onEvent?.(event));
          view.current.update?.(latest.current.data);
          if (control) control.current = view.current;
          // The picture is revealed once its lighting has arrived.
          Promise.resolve(view.current.ready).then(() => { if (!cancelled) setStatus("ready"); }, () => { if (!cancelled) setStatus("failed"); });
        })
        .catch((e) => { console.warn("3D view unavailable:", e.message); if (!cancelled) setStatus("failed"); });
    }, { rootMargin: "200px" });
    io.observe(host.current);
    return () => { cancelled = true; io.disconnect(); view.current?.dispose(); view.current = null; };
  }, [load, control]);

  useEffect(() => { view.current?.update?.(data); }, [data]);

  return (
    <div className={`stage3d ${className}`} data-status={status} role="img" aria-label={label}>
      <div className="stage3d-host" ref={host} />
      {status !== "ready" && <div className="stage3d-fallback">{status === "failed" ? fallback : <span className="spinner" aria-hidden="true" />}</div>}
    </div>
  );
}
