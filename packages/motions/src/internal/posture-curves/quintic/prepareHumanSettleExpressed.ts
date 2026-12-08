import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../body-kinematics/humanPostureHeadingAngles";

/**
 * Prepare a posture given in a frame, placed in the world: its root carried by
 * the frame, and its heading composed after the frame's rotation in the
 * posture's own yaw-pitch-roll convention (`humanPostureHeading`). Joints
 * and limb goals are body-relative and pass through unchanged.
 */
export function prepareHumanSettleExpressed(
  posture: IAutoMovieMotionHumanPosture,
): (frame: IAutoMovieRigidTransform) => IAutoMovieMotionHumanPosture {
  const heading: IAutoMovieQuaternion = humanPostureHeading(posture);
  const { root } = posture;
  return (frame: IAutoMovieRigidTransform): IAutoMovieMotionHumanPosture => {
    const turned: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      frame.rotation,
      root,
    );
    return {
      ...posture,
      root: {
        x: frame.position.x + turned.x,
        y: frame.position.y + turned.y,
        z: frame.position.z + turned.z,
      },
      ...humanPostureHeadingAngles(
        AutoMovieEngineQuaternion.multiply(frame.rotation, heading),
      ),
    };
  };
}
