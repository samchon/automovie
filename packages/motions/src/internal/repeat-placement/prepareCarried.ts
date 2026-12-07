import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
      goal.rotation ?? AutoMovieEngineQuaternion.identity();
    return {
      position: AutoMovieEngineVector3.add(
        goal.point,
        AutoMovieEngineQuaternion.rotateVector(rotation, site.position),
      ),
      rotation: AutoMovieEngineQuaternion.multiply(rotation, site.rotation),
    };
  };
}
