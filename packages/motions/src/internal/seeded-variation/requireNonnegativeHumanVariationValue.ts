import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

/**
 * Refuses a negative length on its axis.
 */
export function requireNonnegativeHumanVariationValue(axis: string, value: number, unit: string): void {
  if (value < 0)
    throw createHumanMotionAbort({
      kind: "parameter",
      axis,
      value,
      feasible: { kind: "range", minimum: 0, maximum: null, unit },
      reason: `a ${axis} of ${value}${unit === "" ? "" : " " + unit}`,
      fix: `give the ${axis} as 0 or more${unit === "m" ? " metres" : unit === "" ? "" : " " + unit}`,
    });
}
