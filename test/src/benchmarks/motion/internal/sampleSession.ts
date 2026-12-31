import { createHash } from "node:crypto";

import type { sessionTrace } from "./sessionTrace.ts";
import { stringifyObservation } from "./stringifyObservation.ts";

/** Capture both limits at every requested time before another call can change a view. */
export function sampleSession(
  start: number,
  end: number,
  read: (
    request: { second: number; side: "left" | "right"; rates: true },
  ) => unknown,
  capture?: ReturnType<typeof sessionTrace>,
  kind = "reader",
  extra: readonly number[] = [],
  stage?: (first: boolean, elapsedMs: number) => void,
): string {
  const hash = createHash("sha256").update("[");
  let first = true;
  for (const second of [end, start, (end + start) / 2, ...extra])
    for (const side of ["left", "right"] as const) {
      const before = stage === undefined ? 0 : performance.now();
      const value = read({ second, side, rates: true });
      stage?.(first, performance.now() - before);
      const encoded = stringifyObservation(value);
      if (!first) hash.update(",");
      hash.update(encoded);
      capture?.recordRead(kind, second, side, encoded);
      first = false;
    }
  return hash.update("]").digest("hex");
}
