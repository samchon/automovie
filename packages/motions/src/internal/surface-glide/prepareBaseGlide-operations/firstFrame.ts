import { AutoMovieCoreMotionPath } from "@automovie/core";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

export function firstFrame(
  sample: AutoMovieCoreMotionPath.ISample,
): IAutoMovieRigidTransform {
  return { position: sample.point, rotation: sample.rotation };
}
