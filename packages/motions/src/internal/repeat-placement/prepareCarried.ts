import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { ILocal } from "./ILocal";

/**
 * A frame fixed on the hand carried by a limb goal's end joint.
 */
export function prepareCarried(
  site: ILocal,
): (goal: IAutoMovieHumanLimbGoal) => IAutoMovieRigidTransform {
  return (goal: IAutoMovieHumanLimbGoal): IAutoMovieRigidTransform => {
    const rotation: IAutoMovieQuaternion =
      goal.rotation ?? AutoMovieCoreQuaternion.identity();
    return {
      position: AutoMovieCoreVector3.add(
        goal.point,
        AutoMovieCoreQuaternion.rotateVector(rotation, site.position),
      ),
      rotation: AutoMovieCoreQuaternion.multiply(rotation, site.rotation),
    };
  };
}
