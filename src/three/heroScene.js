// The landing view: state changes in one component after another, or in the one you click.
import { createBench } from "./bench";
import { NODES, explain } from "../lab/tree";

const AUTO = ["Sidebar", "TopicPage", "Header", "App", "Example"];
const MEMO = new Set(["Header", "Sidebar", "CodeBlock"]);

export function create(host, emit) {
  let clock = 3, turn = 0, commit = 0, bench = null;
  const fire = (trigger) => {
    const active = new Set(explain(trigger, MEMO).keys());
    commit += 1;
    clock = 0;
    bench.set({ active, memo: MEMO, counts: {}, commit });
    emit({ trigger, size: active.size, total: NODES.length });
  };
  bench = createBench(host, {
    counts: false,
    onPick: (id) => { fire(id); clock = -4; },
    onFrame: ({ dt, still }) => {
      if (still) return;
      clock += dt;
      if (clock > 3.4) fire(AUTO[turn++ % AUTO.length]);
    },
  });
  // The memo covers are on the desk from the first picture.
  bench.set({ active: new Set(), memo: MEMO, counts: {}, commit });
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) fire("Sidebar");
  return { ready: bench.ready, dispose: bench.dispose };
}
