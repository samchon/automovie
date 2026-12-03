import type { IAutoMovieMotionLeggedFailure } from "@automovie/interface";

export function refuseLeggedPosture(
  axis: string,
  value: unknown,
  fix: string,
  reason: string = fix,
): IAutoMovieMotionLeggedFailure {
  return { success: false, axis, value, feasible: null, reason, fix };
}
