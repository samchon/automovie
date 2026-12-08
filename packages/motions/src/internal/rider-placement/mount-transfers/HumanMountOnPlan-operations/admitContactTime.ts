import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";

/** A requested event must agree with the fitted support transition. */
export function admitContactTime(
  axis: "commit" | "seatContact",
  proposed: number | undefined,
  fitted: number,
): void {
  if (proposed === undefined || Math.abs(proposed - fitted) <= 1e-9) return;
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis,
    value: proposed,
    feasible: { kind: "range", minimum: fitted, maximum: fitted, unit: "s" },
    reason: `the fitted mount reaches ${axis} at ${fitted.toFixed(3)} s`,
    fix: "use the fitted mount event or omit its explicit assertion",
  });
}
