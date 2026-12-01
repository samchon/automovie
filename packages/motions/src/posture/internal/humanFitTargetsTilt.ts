import type { IAutoMovieMotionHumanBodyFitTypes, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";
import { humanFitTargetsAcross } from "./humanFitTargetsAcross";

/*
 * Least turn from the desired normal to the effector normal, radians.
 */
export function humanFitTargetsTilt(
  target: IAutoMovieMotionHumanBodyFitTypes.ITarget,
  rotation: IAutoMovieQuaternion,
): IAutoMovieVector3 {
  const w: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    target.normal!.world,
  );
  const n: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineQuaternion.rotateVector(rotation, target.normal!.local),
  );
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(w, n);
  const sine: number = AutoMovieEngineVector3.length(axis);
  const angle: number = Math.atan2(sine, AutoMovieEngineVector3.dot(w, n));
  return sine < 1e-12
    ? AutoMovieEngineVector3.scale(humanFitTargetsAcross(w)[0], angle)
    : AutoMovieEngineVector3.scale(axis, angle / sine);
}
