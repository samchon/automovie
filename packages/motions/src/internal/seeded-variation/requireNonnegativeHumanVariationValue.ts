import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import type { IHumanMotionAbortProps } from "../human-refusal-diagnostics/IHumanMotionAbortProps";

/**
 * Refuses a negative length on its axis.
 */
export function requireNonnegativeHumanVariationValue(axis: string, value: number, unit: string): void {
  const finding: IHumanMotionAbortProps | null = nonnegativeHumanVariationFinding(axis, value, unit);
  if (finding !== null) throw createHumanMotionAbort(finding);
}

/** Describe a negative length using the authored axis and unit. */
export function nonnegativeHumanVariationFinding(axis: string, value: number, unit: string): IHumanMotionAbortProps | null {
  return value < 0
    ? {
      kind: "parameter",
      axis,
      value,
      feasible: { kind: "range", minimum: 0, maximum: null, unit },
      reason: `a ${axis} of ${value}${unit === "" ? "" : " " + unit}`,
      fix: `give the ${axis} as 0 or more${unit === "m" ? " metres" : unit === "" ? "" : " " + unit}`,
    }
    : null;
}
