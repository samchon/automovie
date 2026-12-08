import { AutoMovieEngineMotionPath } from "@automovie/engine";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

export function firstFrame(sample: AutoMovieEngineMotionPath.ISample): IAutoMovieRigidTransform {
  return { position: sample.point, rotation: sample.rotation };
}
