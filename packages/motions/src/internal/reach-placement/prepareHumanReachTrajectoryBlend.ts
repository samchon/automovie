import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { captureHumanArmFitInput } from "../../compose/internal/captureHumanArmFitInput";
import { sameHumanArmFitInput } from "../../compose/internal/sameHumanArmFitInput";

/*
 * Two limb goals blended by a weight: the points and the bends linearly, the
 * rotations by spherical interpolation, the contacts linearly where both
 * declare one. Bend placement, the elbow rule and freedom carry over where
 * the two agree.
 * Returns: The reader of the blended goal from the goal at weight 0, the goal
 * at weight 1 and the weight, in [0, 1].
 */
export function prepareHumanReachTrajectoryBlend(): (
  a: IAutoMovieHumanLimbGoal,
  b: IAutoMovieHumanLimbGoal,
  weight: number,
) => IAutoMovieHumanLimbGoal {
  return (
    a: IAutoMovieHumanLimbGoal,
    b: IAutoMovieHumanLimbGoal,
    weight: number,
  ): IAutoMovieHumanLimbGoal => {
    if (weight <= 0) return a;
    if (weight >= 1) return b;
    const rotation: IAutoMovieQuaternion | undefined =
      a.rotation === undefined || b.rotation === undefined
        ? (b.rotation ?? a.rotation)
        : AutoMovieEngineQuaternion.prepareSlerp(a.rotation, b.rotation)(
            weight,
          );
    const contact: IAutoMovieVector3 | undefined =
      a.contact === undefined || b.contact === undefined
        ? weight < 0.5
          ? a.contact
          : b.contact
        : AutoMovieEngineVector3.prepareLerp(a.contact, b.contact)(weight);
    return {
      point: AutoMovieEngineVector3.prepareLerp(a.point, b.point)(weight),
      bend: AutoMovieEngineVector3.prepareLerp(a.bend, b.bend)(weight),
      ...(rotation === undefined ? {} : { rotation }),
      ...(contact === undefined ? {} : { contact }),
      ...(a.bendPlaced === true && b.bendPlaced === true
        ? { bendPlaced: true }
        : {}),
      ...(a.elbow !== undefined && a.elbow === b.elbow
        ? { elbow: a.elbow }
        : {}),
      ...(a.freedom !== undefined &&
      b.freedom !== undefined &&
      (a.freedom === b.freedom ||
        sameHumanArmFitInput(
          captureHumanArmFitInput(a.freedom),
          captureHumanArmFitInput(b.freedom),
        ))
        ? { freedom: a.freedom }
        : {}),
    };
  };
}
