import type { IAutoMovieMotionContactFreedomPath, IAutoMovieRigidTransform, IAutoMovieVector3, IAutoMovieQuaternion, IAutoMovieMotionContactFreedomCylinder } from "@automovie/interface";
import { AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";

/*
 * A path freedom as the cylinder it is at one second, in closed form: the
 * run is the line through the frame's origin along its +X, `length` long and
 * centred there; the contact's nearest point on it (its projection, clamped
 * to the run's ends) gives the slide left to each end, and the run's
 * direction, carried into the hand's frame, is the axis the hand rolls
 * about. Every planner reads the cylinder, never the path.
 * Parameter freedom: The path freedom.
 * Returns: The reader of the cylinder, its axis in the hand's frame, at the
 * run's world frame, the contact's world point and the hand's world rotation.
 */
export function prepareHumanContactFreedomResolved(
  freedom: IAutoMovieMotionContactFreedomPath,
): (
  run: IAutoMovieRigidTransform,
  contact: IAutoMovieVector3,
  hand: IAutoMovieQuaternion,
) => IAutoMovieMotionContactFreedomCylinder {
  const half: number = freedom.length / 2;
  return (
    run: IAutoMovieRigidTransform,
    contact: IAutoMovieVector3,
    hand: IAutoMovieQuaternion,
  ): IAutoMovieMotionContactFreedomCylinder => {
    const direction: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineQuaternion.rotateVector(run.rotation, {
        x: 1,
        y: 0,
        z: 0,
      }),
    );
    const along: number = Math.min(
      half,
      Math.max(
        -half,
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(contact, run.position),
          direction,
        ),
      ),
    );
    return {
      type: "cylinder",
      axis: AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(hand),
        direction,
      ),
      slide: { back: along + half, ahead: half - along },
    };
  };
}
