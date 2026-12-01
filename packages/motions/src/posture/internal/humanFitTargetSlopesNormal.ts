import type { IAutoMovieMotionHumanBodyFitTypes, IAutoMovieQuaternion, IAutoMovieMotionHumanJacobian, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";

/*
 * Derivatives of the least turn between the goal and effector normals:
 * differentiate atan2 of cross length and dot, and its turn axis together.
 * Parameter goal: The requested local effector and goal-frame normal directions.
 * Parameter rotation: Current effector rotation in the target frame.
 * Parameter motions: Relative angular velocities in that frame, in variable
 * order.
 * Returns: Full normal-error derivative vectors, before transverse projection
 * and solved-unit scaling.
 * For an antiparallel starting normal when a derivative is
 * requested.
 */
export function humanFitTargetSlopesNormal(
  goal: NonNullable<IAutoMovieMotionHumanBodyFitTypes.ITarget["normal"]>,
  rotation: IAutoMovieQuaternion,
  motions: readonly IAutoMovieMotionHumanJacobian.ITwist[],
): IAutoMovieVector3[] {
  if (motions.length === 0) return [];
  const w: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(goal.world);
  const n: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineQuaternion.rotateVector(rotation, goal.local),
  );
  const c: IAutoMovieVector3 = AutoMovieEngineVector3.cross(w, n);
  const sine: number = AutoMovieEngineVector3.length(c);
  const cosine: number = AutoMovieEngineVector3.dot(w, n);
  if (sine < Math.sqrt(Number.EPSILON)) {
    if (cosine < 0)
      throw new Error(
        "A planar-normal fit needs a non-antiparallel starting normal",
      );
    return motions.map(
      (motion: IAutoMovieMotionHumanJacobian.ITwist): IAutoMovieVector3 =>
        AutoMovieEngineVector3.subtract(
          motion.angular,
          AutoMovieEngineVector3.scale(w, AutoMovieEngineVector3.dot(w, motion.angular)),
        ),
    );
  }
  const angle: number = Math.atan2(sine, cosine);
  return motions.map(
    (motion: IAutoMovieMotionHumanJacobian.ITwist): IAutoMovieVector3 => {
      const dn: IAutoMovieVector3 = AutoMovieEngineVector3.cross(motion.angular, n);
      const dc: IAutoMovieVector3 = AutoMovieEngineVector3.cross(w, dn);
      const ds: number = AutoMovieEngineVector3.dot(c, dc) / sine;
      const dt: number = cosine * ds - sine * AutoMovieEngineVector3.dot(w, dn);
      return AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(dc, angle / sine),
        AutoMovieEngineVector3.scale(c, dt / sine - (angle * ds) / (sine * sine)),
      );
    },
  );
}
