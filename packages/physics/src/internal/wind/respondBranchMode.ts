import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IBranchBeam } from "./IBranchBeam";

/**
 * The steady response of a beam's damped mode to a harmonic load: the factor on
 * its amplitude and the lag of its phase, radians.
 */
export function respondBranchMode(
  { omega, damping }: IBranchBeam,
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
