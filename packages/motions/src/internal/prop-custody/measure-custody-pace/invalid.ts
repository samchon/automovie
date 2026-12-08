import type { IAutoMovieMotionHumanMeasureFailure } from "@automovie/interface";

/** Describe an out-of-range pacing input. */
export function invalid(
  axis: string,
  value: number,
  minimum: number,
  maximum: number,
  unit: string,
): IAutoMovieMotionHumanMeasureFailure {
  return {
    success: false,
    kind: "parameter",
    axis,
    value,
    feasible: { kind: "range", minimum, maximum, unit },
    reason: `${axis} cannot be ${value} at this walking rate`,
    fix: `give a ${axis} between ${minimum} and ${maximum} ${unit}`,
  };
}
