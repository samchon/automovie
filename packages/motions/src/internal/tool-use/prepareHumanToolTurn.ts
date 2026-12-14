import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IToolGripPose } from "./IToolGripPose";

/**
 * A held tool's working pose turned about a fixed world axis through a pivot
 * (`useTool`): a hammer's head raised about the grip, a screwdriver turned
 * about its own line through the work point.
 * Parameter pose: The working pose: the grip's world point, metres, and the hand's
 * world rotation.
 * Parameter axis: The world axis the pose turns about; need not be unit length.
 * Parameter about: The world point the axis passes through, metres.
 * Returns: For a turn in degrees (right-handed about `axis`), the turned grip
 * and hand rotation, fresh records.
 */
export function prepareHumanToolTurn(
  pose: IToolGripPose,
  axis: IAutoMovieVector3,
  about: IAutoMovieVector3,
): (degrees: number) => IToolGripPose {
  const turning: ReturnType<typeof AutoMovieCoreQuaternion.prepareAxisAngle> =
    AutoMovieCoreQuaternion.prepareAxisAngle(axis);
  const orbit: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    pose.grip,
    about,
  );
  return (degrees: number): IToolGripPose => {
    const turn: IAutoMovieQuaternion = turning(degrees);
    return {
      grip: AutoMovieCoreVector3.add(
        about,
        AutoMovieCoreQuaternion.rotateVector(turn, orbit),
      ),
      rotation: AutoMovieCoreQuaternion.multiply(turn, pose.rotation),
    };
  };
}
