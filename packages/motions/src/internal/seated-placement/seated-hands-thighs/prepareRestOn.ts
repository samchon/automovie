import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, AutoMovieHumanSide, IAutoMovieMotionHumanPosture, IAutoMovieResolvedBones, IAutoMovieHumanLimbGoal, IAutoMovieResolvedBone, IAutoMovieVector3, IAutoMovieQuaternion } from "@automovie/interface";
import { AutoMovieMotionHumanBend } from "../../../authoring/AutoMovieMotionHumanBend";
import { prepareHumanArmTargetGoal } from "../../arm-targeting/prepareHumanArmTargetGoal";

import type { PalmRests as SeatedHandsThighsPalmRests } from "./PalmRests";
import { prepareHeading } from "./prepareHeading";
import { prepareLaid as seatedHandsThighsPrepareLaid } from "./prepareLaid";
import { prepareRotation } from "../../hand-placement/human-hand/prepareRotation";

/**
 * One resting palm's goal: the palm at the thigh's front region, slid the
 * given distance toward the knee.
 */
export function prepareRestOn(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  skin: SeatedHandsThighsPalmRests[AutoMovieHumanSide] | undefined,
): (
  posture: IAutoMovieMotionHumanPosture,
  bones: IAutoMovieResolvedBones,
  slide: number,
) => IAutoMovieHumanLimbGoal {
  const frame: IAutoMovieMotionHumanBody["surfaces"]["regions"]["thighFrontLeft"] =
    side === "left"
      ? body.surfaces.regions.thighFrontLeft
      : body.surfaces.regions.thighFrontRight;
  const thighAt: number = AutoMovieEngineBoneIndex[frame.bone];
  const lowerLeg: number =
    side === "left"
      ? AutoMovieEngineBoneIndex.leftLowerLeg
      : AutoMovieEngineBoneIndex.rightLowerLeg;
  const upperArm: number =
    side === "left"
      ? AutoMovieEngineBoneIndex.leftUpperArm
      : AutoMovieEngineBoneIndex.rightUpperArm;
  const headingOf: ReturnType<typeof prepareHeading> = prepareHeading(side);
  const laidOn: ReturnType<typeof seatedHandsThighsPrepareLaid> = seatedHandsThighsPrepareLaid(
    body,
    side,
    skin,
  );
  const rotate: ReturnType<typeof prepareRotation> =
    prepareRotation(side);
  const hang: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
    AutoMovieMotionHumanBend.prepareHang(body, side, 0.2);
  const targetGoal: ReturnType<typeof prepareHumanArmTargetGoal> =
    prepareHumanArmTargetGoal(body, side);
  return (
    posture: IAutoMovieMotionHumanPosture,
    bones: IAutoMovieResolvedBones,
    slide: number,
  ): IAutoMovieHumanLimbGoal => {
    const thigh: IAutoMovieResolvedBone = bones[thighAt]!;
    const region: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      thigh.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(
        thigh.worldRotation,
        frame.point,
      ),
    );
    const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      thigh.worldRotation,
      frame.normal,
    );
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      bones[lowerLeg]!.worldPosition,
      thigh.worldPosition,
    );
    const toward: IAutoMovieVector3 =
      AutoMovieEngineVector3.normalize(along);
    const point: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      region,
      toward,
      slide,
    );
    // The palm lies on the thigh at any heading about its normal: the
    // fingers point along the thigh where the arm's own line from the
    // shoulder to the contact allows it, and within the wrist's deviation of
    // that line otherwise (`prepareHeading`). Along an astride rider's
    // splayed thigh the fingers asked the forearm for a twist beyond its
    // range, which the fit met at the range's end with the forearm folded
    // into the trunk.
    const reach: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      point,
      bones[upperArm]!.worldPosition,
    );
    const laidReach: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      reach,
      normal,
      -AutoMovieEngineVector3.dot(reach, normal),
    );
    const rotation: IAutoMovieQuaternion = rotate({
      fingers: headingOf(
        along,
        laidReach,
        normal,
        AutoMovieEngineVector3.subtract(thigh.worldPosition, posture.root),
      ),
      palm: AutoMovieEngineVector3.scale(normal, -1),
    });
    return targetGoal({
      surface: "palm",
      shape: "flat",
      point: laidOn(posture, rotation, thigh, point, normal, slide > 0),
      rotation,
      bend: hang(posture),
    });
  };
}
