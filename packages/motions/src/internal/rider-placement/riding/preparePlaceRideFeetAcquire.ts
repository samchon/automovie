import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPlaceRideFeetRideFoot } from "./IPlaceRideFeetRideFoot";

/**
 * Move the displayed ball from its carried pose to the surface, level with
 * its forward slope.
 */
export function preparePlaceRideFeetAcquire(
  foot: Pick<IPlaceRideFeetRideFoot, "contact">,
): (
  goal: IAutoMovieHumanLimbGoal,
  target: IAutoMovieMotionHumanProp.IPlacedPoint,
  level: IAutoMovieQuaternion,
  inverse: IAutoMovieQuaternion,
  weight: number,
) => IAutoMovieHumanLimbGoal {
  const pitch = AutoMovieCoreQuaternion.prepareAxisAngle({
    x: 1,
    y: 0,
    z: 0,
  });
  return (
    goal: IAutoMovieHumanLimbGoal,
    target: IAutoMovieMotionHumanProp.IPlacedPoint,
    level: IAutoMovieQuaternion,
    inverse: IAutoMovieQuaternion,
    weight: number,
  ): IAutoMovieHumanLimbGoal => {
    const entry: IAutoMovieQuaternion = goal.rotation ?? level;
    const normal: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      inverse,
      target.normal,
    );
    const bearing: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
      level,
      pitch((Math.atan2(normal.z, normal.y) * 180) / Math.PI),
    );
    const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareSlerp(
      entry,
      bearing,
    )(weight);
    const ball: IAutoMovieVector3 = AutoMovieCoreVector3.prepareLerp(
      AutoMovieCoreVector3.add(
        goal.point,
        AutoMovieCoreQuaternion.rotateVector(entry, foot.contact),
      ),
      target.point,
    )(weight);
    // The entry seed prescribes a fit for its entering target and rotation.
    const { seed: _seed, ...entering }: IAutoMovieHumanLimbGoal = goal;
    return {
      ...entering,
      point: AutoMovieCoreVector3.subtract(
        ball,
        AutoMovieCoreQuaternion.rotateVector(rotation, foot.contact),
      ),
      contact: foot.contact,
      rotation,
    };
  };
}
