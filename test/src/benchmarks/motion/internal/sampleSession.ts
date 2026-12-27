import { digest } from "./digest.ts";
import type { sessionTrace } from "./sessionTrace.ts";

/** Capture both limits at each of the three reader samples before another call can change a view. */
export function sampleSession(
  start: number,
  end: number,
  read: (
    request: { second: number; side: "left" | "right"; rates: true },
  ) => unknown,
  capture?: ReturnType<typeof sessionTrace>,
  kind = "reader",
): string {
  const values: unknown[] = [];
  for (const second of [end, start, (end + start) / 2])
    for (const side of ["left", "right"] as const) {
      const value = read({ second, side, rates: true });
      capture?.record(kind, { second, side, value });
      values.push(value);
    }
  return digest(values);
}
