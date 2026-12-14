import { AutoMovieCoreMath, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A hand's place as the hand effector's world frame: its origin at the point,
 * +Y out of the palm and +Z along the fingers, the effector frame of
 * `IAutoMovieMotionHumanEffector`. The fingers' direction is taken square to
 * the palm's normal.
 *
 * @param point The palm's centre, world metres.
 * @param palm The palm's outward normal, a unit world vector.
 * @param fingers The fingers' direction, a world vector off the normal.
 * @returns The frame.
 */
export function handEffectorFrame(
  point: IAutoMovieVector3,
  palm: IAutoMovieVector3,
  fingers: IAutoMovieVector3,
): IAutoMovieRigidTransform {
  const z: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
    AutoMovieCoreVector3.subtract(
      fingers,
      AutoMovieCoreVector3.scale(
        palm,
        AutoMovieCoreVector3.dot(fingers, palm),
      ),
    ),
  );
  return {
    position: point,
    rotation: AutoMovieCoreMath.quaternionFromBasis(
      AutoMovieCoreVector3.cross(palm, z),
      palm,
      z,
    ),
  };
}
