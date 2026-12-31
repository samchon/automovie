import { Session } from "node:inspector/promises";

import { SESSION_CALLS } from "./SESSION_CALLS.ts";

/** Count calls in the measured bundles alone. Instrumented trials supply no timing evidence. */
export async function sessionCounts<Value>(enabled: boolean, run: () => Value) {
  if (!enabled) return { value: run() };
  const session = new Session();
  session.connect();
  try {
    await session.post("Profiler.enable");
    await session.post("Profiler.startPreciseCoverage", {
      callCount: true,
      detailed: false,
    });
    const value = run();
    const { result } = await session.post("Profiler.takePreciseCoverage");
    await session.post("Profiler.stopPreciseCoverage");
    // Only report functions actually found by V8. A missing function is
    // unobserved, never an inferred zero. Offsets separate namesakes.
    const calls: Record<string, number> = {};
    for (const script of result) {
      const owner = script.url.replaceAll("\\", "/").split("/packages/")[1];
      if (!owner) continue;
      for (const fn of script.functions) {
        const name = fn.functionName.replace(/\d+$/u, "");
        if (!SESSION_CALLS.has(name)) continue;
        const { startOffset, count } = fn.ranges[0]!;
        calls[`${owner}#${fn.functionName}@${startOffset}`] = count;
      }
    }
    return { value, calls };
  } finally {
    session.disconnect();
  }
}
