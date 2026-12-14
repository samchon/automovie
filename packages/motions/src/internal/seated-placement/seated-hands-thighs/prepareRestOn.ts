import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../../authoring/AutoMovieMotionHumanBend";
import { prepareHumanArmTargetGoal } from "../../arm-targeting/prepareHumanArmTargetGoal";
import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { prepareRotation } from "../../hand-placement/human-hand/prepareRotation";
import type { PalmRests as SeatedHandsThighsPalmRests } from "./PalmRests";
import { prepareHeading } from "./prepareHeading";
import { prepareLaid as seatedHandsThighsPrepareLaid } from "./prepareLaid";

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
      AutoMovieEngineQuaternion.rotateVector(thigh.worldRotation, frame.point),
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
    const outward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      humanPostureHeading(posture),
      { x: side === "left" ? 1 : -1, y: 0, z: 0 },
    );
    const rawFingers: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      headingOf(
        along,
        laidReach,
        normal,
        AutoMovieEngineVector3.subtract(thigh.worldPosition, posture.root),
      ),
    );
    // Keep the medial index fingertip on its own side of the sagittal midline
    // when narrow or raised knees turn the arm's reach inward across the thighs.
    const fingerSpan: number = body.measure.hand * 0.65;
    const minTipClearance: number = 0.03 + body.measure.handBreadth * 0.5;
    const palmOut: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(point, posture.root),
      outward,
    );
    const tipOut: number =
      palmOut + fingerSpan * AutoMovieEngineVector3.dot(rawFingers, outward);
    let fingers: IAutoMovieVector3 = rawFingers;
    if (tipOut < minTipClearance) {
      const laidOut: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
        outward,
        normal,
        -AutoMovieEngineVector3.dot(outward, normal),
      );
      const laidOutLen: number = AutoMovieEngineVector3.length(laidOut);
      const laidAlong: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
        along,
        normal,
        -AutoMovieEngineVector3.dot(along, normal),
      );
      const alongLen: number = AutoMovieEngineVector3.length(laidAlong);
      if (alongLen > 1e-9) {
        const alongUnit: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
          laidAlong,
          1 / alongLen,
        );
        const targetDir: IAutoMovieVector3 =
          laidOutLen > 1e-9 &&
          palmOut + fingerSpan * AutoMovieEngineVector3.dot(alongUnit, outward) < minTipClearance
            ? AutoMovieEngineVector3.normalize(
                AutoMovieEngineVector3.add(
                  alongUnit,
                  AutoMovieEngineVector3.scale(laidOut, 0.35 / laidOutLen),
                ),
              )
            : alongUnit;
        const targetOut: number = AutoMovieEngineVector3.dot(targetDir, outward);
        const rawOut: number = AutoMovieEngineVector3.dot(rawFingers, outward);
        const neededOut: number = (minTipClearance - palmOut) / fingerSpan;
        if (targetOut > rawOut + 1e-6) {
          const blend: number = Math.min(
            1,
            Math.max(0, (neededOut - rawOut) / (targetOut - rawOut)),
          );
          fingers = AutoMovieEngineVector3.normalize(
            AutoMovieEngineVector3.add(
              AutoMovieEngineVector3.scale(rawFingers, 1 - blend),
              AutoMovieEngineVector3.scale(targetDir, blend),
            ),
          );
        }
      }
    }
    const rotation: IAutoMovieQuaternion = rotate({
      fingers,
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
