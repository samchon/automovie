import { AutoMovieEngineHumanoidRestFrame } from "@automovie/engine";
import type {
  AutoMovieClinicalAxis,
  AutoMovieHumanoidBone,
} from "@automovie/interface";

/**
 * A clinical axis's rest, degrees: the angle whose rig angle is zero.
 */
export function rest(
  bone: AutoMovieHumanoidBone,
  axis: AutoMovieClinicalAxis,
): number {
  return AutoMovieEngineHumanoidRestFrame[bone]?.[axis]?.neutral ?? 0;
}
