import { beforeEach } from "vitest";

import { useStageCompiler } from "./useStageCompiler";

/** Observe pose requests in the suite's compiler without changing its work. */
export function usePoseCounts() {
  let executed: number = 0;
  let reused: number = 0;
  let verified: number = 0;
  let depth: number = 0;
  let active: number = 0;
  useStageCompiler({
    observe({ name, type }, onComplete) {
      if (name !== "stagingCompilation.pose") return;
      if (type === "reuse") ++reused;
      if (type === "verify") ++verified;
      if (type !== "execute") return;
      ++executed;
      depth = Math.max(depth, ++active);
      onComplete?.(() => { --active; });
    },
  });
  beforeEach(() => {
    executed = 0;
    reused = 0;
    verified = 0;
    depth = 0;
  });
  return () => ({ executed, reused, verified, depth, active });
}
