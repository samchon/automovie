import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IBeamResponse } from "./IBeamResponse";

/**
 * The steady response of a beam's damped mode to a harmonic load: the factor on
 * its amplitude and the lag of its phase, radians.
 *
 * One mode stands for all of them. With `x` the rate over `omega` and `d` the damping ratio, a mode at
 * its rate differs from the static answer by the share
 *
 * `e(x) = x √(x² + 4 d²) / √((1 - x²)² + 4 d² x²)`,
 *
 * which grows with `x` up to 1. The modes of a bare beam all swing faster than `omega`
 * ({@link measureBeam}), so none differs from its static answer by more. The magnitudes of what the
 * modes of a cylinder add to the slope of its tip under an even load sum to less than 1.11 of the
 * slope. Its answer to a gust with `x` up to 1 is therefore wrong by at most `2.11 e(x)` of the
 * static answer to that gust, where all modes have the same damping ratio. That is 0.09 for
 * `x = 0.1` and `d = 0.2`.
 *
 * No bound is known for a gust with `x` above 1, for a taper, or for a beam with heavy plates.
 */
export function respondBeamMode(
  { omega, damping }: IBeamResponse,
  rate: number,
): { gain: number; lag: number } {
  const relative: number = rate / omega;
  const inPhase: number = 1 - relative * relative;
  const outOfPhase: number = 2 * damping * relative;
  return {
    gain: 1 / AutoMovieGeometryMath.hypot(inPhase, outOfPhase),
    lag: AutoMovieGeometryMath.atan2(outOfPhase, inPhase),
  };
}
