import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { sameInstant } from "./sameInstant";

/** Admit a named second within the rounding of the phase-clock arithmetic. */
export function matchInstant(axis: string, actual: number | undefined, expected: number | undefined): void {
  if (actual !== undefined && expected !== undefined && sameInstant(actual, expected)) return;
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis,
    value: actual,
    feasible: expected === undefined
      ? null
      : { kind: "range", minimum: expected, maximum: expected, unit: "s" },
    reason: expected === undefined
      ? `the fall has no canopy, but ${axis} is set`
      : `${axis} must be the measured second ${expected} on the action clock`,
    fix: expected === undefined
      ? "omit open without a canopy"
      : "add the second from measureFall to the exit second",
  });
}
