import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The launch velocity that covers a displacement in a given time without drag.
 *
 * Inverts Drake a09e1934, multibody/benchmarks/free_body/free_body.cc:115-128
 * and test/multibody_plant_free_body_test.cc:92-117.
 */
export function launchToReach(
  delta: IAutoMovieVector3,
  seconds: number,
): IAutoMovieVector3 {
  return {
    x: delta.x / seconds,
    y: delta.y / seconds + (Gravity.STANDARD * seconds) / 2,
    z: delta.z / seconds,
  };
}
