import type { AutoMovieHumanoidBone, AutoMovieClinicalAxis } from "@automovie/interface";
import { AutoMovieEngineHumanoidRestFrame } from "@automovie/engine";

/**
 * A clinical axis's rest, degrees: the angle whose rig angle is zero.
 */
export function rest(
  bone: AutoMovieHumanoidBone,
  axis: AutoMovieClinicalAxis,
): number {
  return AutoMovieEngineHumanoidRestFrame[bone]?.[axis]?.neutral ?? 0;
}
