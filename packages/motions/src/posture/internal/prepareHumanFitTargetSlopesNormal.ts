import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * Derivatives of the least turn between the goal and effector normals:
 * differentiate atan2 of cross length and dot, and its turn axis together.
 * Parameter goal: The requested local effector and goal-frame normal directions.
 * Returns: The reader of the full normal-error derivative vectors, before
 * transverse projection and solved-unit scaling, from the current effector
 * rotation in the target frame and the relative angular velocities in that
 * frame, in variable order.
 * For an antiparallel starting normal when a derivative is
 * requested.
 */
export function prepareHumanFitTargetSlopesNormal(
  goal: NonNullable<IAutoMovieMotionHumanBodyFitTypes.ITarget["normal"]>,
): (
  rotation: IAutoMovieQuaternion,
  motions: readonly IAutoMovieMotionHumanJacobian.ITwist[],
) => IAutoMovieVector3[] {
  const w: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(goal.world);
  const local: IAutoMovieVector3 = goal.local;
  return (
    rotation: IAutoMovieQuaternion,
    motions: readonly IAutoMovieMotionHumanJacobian.ITwist[],
  ): IAutoMovieVector3[] => {
    if (motions.length === 0) return [];
    const n: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineQuaternion.rotateVector(rotation, local),
    );
    const c: IAutoMovieVector3 = AutoMovieEngineVector3.cross(w, n);
    const sine: number = AutoMovieEngineVector3.length(c);
    const cosine: number = AutoMovieEngineVector3.dot(w, n);
    if (sine < SMALL) {
      if (cosine < 0)
        throw new Error(
          "A planar-normal fit needs a non-antiparallel starting normal",
        );
      return motions.map(
        (motion: IAutoMovieMotionHumanJacobian.ITwist): IAutoMovieVector3 =>
          AutoMovieEngineVector3.subtract(
            motion.angular,
            AutoMovieEngineVector3.scale(
              w,
              AutoMovieEngineVector3.dot(w, motion.angular),
            ),
          ),
      );
    }
    const angle: number = Math.atan2(sine, cosine);
    return motions.map(
      (motion: IAutoMovieMotionHumanJacobian.ITwist): IAutoMovieVector3 => {
        const dn: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
          motion.angular,
          n,
        );
        const dc: IAutoMovieVector3 = AutoMovieEngineVector3.cross(w, dn);
        const ds: number = AutoMovieEngineVector3.dot(c, dc) / sine;
        const dt: number = cosine * ds - sine * AutoMovieEngineVector3.dot(w, dn);
        return AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(dc, angle / sine),
          AutoMovieEngineVector3.scale(
            c,
            dt / sine - (angle * ds) / (sine * sine),
          ),
        );
      },
    );
  };
}

/*
 * The sine under which the two normals are read as parallel.
 */
const SMALL: number = Math.sqrt(Number.EPSILON);
