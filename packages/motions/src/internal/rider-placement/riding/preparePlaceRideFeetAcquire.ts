import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { humanPostureHeading } from "../../../posture/internal/humanPostureHeading";
import type { IPlaceRideFeetRideFoot } from "./IPlaceRideFeetRideFoot";

/*
 * Move the displayed ball from its carried pose to the surface, level with
 * its forward slope.
 */
export function preparePlaceRideFeetAcquire(
  foot: IPlaceRideFeetRideFoot,
): (
  pose: IAutoMovieMotionHumanPosture,
  t: number,
  weight: number,
) => IAutoMovieHumanLimbGoal {
  const pitch = AutoMovieEngineQuaternion.prepareAxisAngle({
    x: 1,
    y: 0,
    z: 0,
  });
  return (
    pose: IAutoMovieMotionHumanPosture,
    t: number,
    weight: number,
  ): IAutoMovieHumanLimbGoal => {
    const goal: IAutoMovieHumanLimbGoal = (
      foot.side === "left" ? pose.limbs.leftLeg : pose.limbs.rightLeg
    )!;
    if (weight <= 0) return goal;
    const level: IAutoMovieQuaternion = humanPostureHeading(pose);
    const entry: IAutoMovieQuaternion = goal.rotation ?? level;
    const target: IAutoMovieMotionHumanProp.IPlacedPoint = foot.at(t);
    const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(level),
      target.normal,
    );
    const bearing: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      level,
      pitch((Math.atan2(normal.z, normal.y) * 180) / Math.PI),
    );
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareSlerp(
      entry,
      bearing,
    )(weight);
    const ball: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
      AutoMovieEngineVector3.add(
        goal.point,
        AutoMovieEngineQuaternion.rotateVector(entry, foot.contact),
      ),
      target.point,
    )(weight);
    // The entry seed prescribes a fit for its entering target and rotation.
    const { seed: _seed, ...entering }: IAutoMovieHumanLimbGoal = goal;
    return {
      ...entering,
      point: AutoMovieEngineVector3.subtract(
        ball,
        AutoMovieEngineQuaternion.rotateVector(rotation, foot.contact),
      ),
      contact: foot.contact,
      rotation,
    };
  };
}
