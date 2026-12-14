import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanMountPushPitch } from "./IHumanMountPushPitch";

/**
 * A goal's foot turned about a point of its own (`pitch`).
 * Parameter goal: The leg's goal.
 * Parameter rotation: The foot's world rotation.
 * Parameter pivot: The point it turns about, world metres.
 * Parameter turn: The turn.
 * Returns: The goal with its ankle and foot turned.
 */
export function HumanMountPushPitched(
  goal: IAutoMovieHumanLimbGoal,
  rotation: IAutoMovieQuaternion,
  pivot: IAutoMovieVector3,
  turn: IHumanMountPushPitch,
): IAutoMovieHumanLimbGoal {
  const down: IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareAxisAngle(
    turn.axis,
  )(turn.degrees);
  return {
    ...goal,
    point: AutoMovieCoreVector3.add(
      pivot,
      AutoMovieCoreQuaternion.rotateVector(
        down,
        AutoMovieCoreVector3.subtract(goal.point, pivot),
      ),
    ),
    rotation: AutoMovieCoreQuaternion.multiply(down, rotation),
  };
}
