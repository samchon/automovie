import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
    const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      point,
      chest,
    );
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(
        toward,
        AutoMovieEngineVector3.scale(
          line,
          AutoMovieEngineVector3.dot(toward, line),
        ),
      ),
    );
    const rotation: IAutoMovieQuaternion = align({ normal, forward: line });
    const wrist: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      point,
      AutoMovieEngineQuaternion.rotateVector(rotation, contact),
    );
    return {
      point: wrist,
      rotation,
      contact,
      bend: AutoMovieEngineVector3.add(
        wrist,
        AutoMovieEngineVector3.add(AutoMovieEngineVector3.scale(normal, -0.2), {
          x: 0,
          y: -0.15,
          z: 0,
        }),
      ),
    };
  };
}
