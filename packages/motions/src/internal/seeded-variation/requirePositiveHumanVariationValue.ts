import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import type { IHumanMotionAbortProps } from "../human-refusal-diagnostics/IHumanMotionAbortProps";

/**
 * Refuses a duration that is not positive on its axis.
 */
export function requirePositiveHumanVariationValue(axis: string, value: number): void {
  const finding: IHumanMotionAbortProps | null = positiveHumanVariationFinding(axis, value);
  if (finding !== null) throw createHumanMotionAbort(finding);
}

/** Identify the rejected duration before selecting its receiving boundary. */
export function positiveHumanVariationFinding(axis: string, value: number): IHumanMotionAbortProps | null {
  return value <= 0
    ? {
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
    }
    : null;
}
