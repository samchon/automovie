import { createHumanMotionAbort, type HumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

/** Locate a failed flank or palm fit at the partner the caller can move. */
export function unreachable(partner: string, value: unknown, reason: string, maximum?: number): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "reach",
    axis: "partner",
    value,
    ...(maximum === undefined ? {} : { feasible: { kind: "range", minimum: 0, maximum, unit: "m" } }),
    reason: `${partner}: ${reason}`,
    fix: "stage the partner nearer with enough room round their flank",
  });
}
