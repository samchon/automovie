import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

/**
 * Refuses a duration that is not positive on its axis.
 */
export function requirePositiveHumanVariationValue(axis: string, value: number): void {
  if (value <= 0)
    throw createHumanMotionAbort({
      kind: "parameter",
      axis,
      value,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit: "s",
        open: "minimum",
      },
      reason: `a movement of ${value} s`,
      fix: "give the movement a positive duration in seconds",
    });
}
