import type {
  IAutoMovieMetaball,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { metaballSizeRatio } from "./metaballSizeRatio";

/**
 * Create a ball of a visible size.
 *
 * @param size Distance at which the ball alone has the density one, in metres.
 * @param hardness Density at the centre, greater than one.
 */
export function createMetaball(
  id: string,
  center: AutoMovieVector3Tuple,
  size: number,
  hardness: number,
): IAutoMovieMetaball.IBall {
  return {
    id,
    center,
    radius: size / metaballSizeRatio(hardness),
    strength: hardness,
  };
}
