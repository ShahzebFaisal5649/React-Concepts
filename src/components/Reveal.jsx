import { useEffect, useRef, useState } from "react";

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// Fades a block in as it enters the screen.
export default function Reveal({ as: Tag = "div", className = "", delay = 0, children, ...rest }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShown(true); io.disconnect(); } }, { threshold: 0.08 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return <Tag ref={ref} className={`reveal ${shown ? "in" : ""} ${className}`} style={{ "--delay": `${delay}ms` }} {...rest}>{children}</Tag>;
}

// Counts up to a number.
export function CountUp({ value }) {
  const [shown, setShown] = useState(still() ? value : 0);
  const from = useRef(shown);
  useEffect(() => {
    if (still()) { setShown(value); return; }
    let raf;
    const start = performance.now(), origin = from.current;
    const step = (now) => {
      const k = Math.min(1, (now - start) / 700);
      const next = Math.round(origin + (value - origin) * (1 - (1 - k) ** 3));
      from.current = next;
      setShown(next);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <span className="count">{shown}</span>;
}
