import { createBench } from "../three/bench";

export function create(host, emit) {
  const bench = createBench(host, { onPick: emit });
  return { ready: bench.ready, update: bench.set, dispose: bench.dispose };
}
