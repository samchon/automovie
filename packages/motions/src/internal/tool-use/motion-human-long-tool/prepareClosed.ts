import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { HumanHandAxis } from "../../hand-kinematics/HumanHandAxis";

/**
 * A hand closed round a line at a point, the palm toward it from the chest's
 * side.
 */
export function prepareClosed(
  contact: IAutoMovieVector3,
  align: (
    world: Pick<IAutoMovieMotionHumanHand.IFrame, HumanHandAxis>,
  ) => IAutoMovieQuaternion,
  chest: IAutoMovieVector3,
): (
  point: IAutoMovieVector3,
  line: IAutoMovieVector3,
) => IAutoMovieHumanLimbGoal {
  return (
    point: IAutoMovieVector3,
    line: IAutoMovieVector3,
  ): IAutoMovieHumanLimbGoal => {
    const toward: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      point,
      chest,
    );
    const normal: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      AutoMovieCoreVector3.subtract(
        toward,
        AutoMovieCoreVector3.scale(
          line,
          AutoMovieCoreVector3.dot(toward, line),
        ),
      ),
    );
    const rotation: IAutoMovieQuaternion = align({ normal, forward: line });
    const wrist: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      point,
      AutoMovieCoreQuaternion.rotateVector(rotation, contact),
    );
    return {
      point: wrist,
      rotation,
      contact,
      bend: AutoMovieCoreVector3.add(
        wrist,
        AutoMovieCoreVector3.add(AutoMovieCoreVector3.scale(normal, -0.2), {
          x: 0,
          y: -0.15,
          z: 0,
        }),
      ),
    };
  };
}
