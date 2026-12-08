import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMountRider,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../../authoring/AutoMovieMotionHumanBend";
import { HumanHandShape } from "../../hand-kinematics/presets/HumanHandShape";
import { prepareRotation } from "../../hand-placement/human-hand/prepareRotation";
import type { IHumanMountRiderFree } from "./IHumanMountRiderFree";
import type { IHumanMountRiderWrist } from "./IHumanMountRiderWrist";
import { prepareHumanMountRiderWrist } from "./prepareHumanMountRiderWrist";

/**
 * A held grip requires its free origin only before acquisition finishes.
 */
export function prepareHumanMountRiderHeld(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  elbowClearance: number = 0,
): (
  posture: IAutoMovieMotionHumanPosture,
  grip: IAutoMovieMotionHumanMountRider.IHoldGrip,
  ratio: number,
  closed: IAutoMovieMotionHumanPosture["joints"],
  free: () => IHumanMountRiderFree,
) => IAutoMovieMotionHumanMountRider.IHoldResult {
  const wrist = prepareHumanMountRiderWrist(body);
  const rotationOf: ReturnType<typeof prepareRotation> =
    prepareRotation(side);
  const hangOf: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
    AutoMovieMotionHumanBend.prepareHang(
      body,
      side,
      0.2 + elbowClearance / body.measure.upperArm,
    );
  const relaxed: IAutoMovieMotionHumanPosture["joints"] = HumanHandShape(
    side,
    "relaxed",
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
    grip: IAutoMovieMotionHumanMountRider.IHoldGrip,
    ratio: number,
    closed: IAutoMovieMotionHumanPosture["joints"],
    free: () => IHumanMountRiderFree,
  ): IAutoMovieMotionHumanMountRider.IHoldResult => {
    const s: number = Math.min(1, Math.max(0, ratio));
    const {
      point: target,
      fingers,
      contact,
      rotation: rein,
    }: IHumanMountRiderWrist = wrist(posture, grip);
    const turned: IAutoMovieQuaternion =
      rein ??
      rotationOf({
        fingers,
        palm: AutoMovieEngineVector3.scale(grip.normal, -1),
      });
    let point: IAutoMovieVector3 = target;
    let rotation: IAutoMovieQuaternion = turned;
    const hang: IAutoMovieVector3 = hangOf(posture);
    let bend: IAutoMovieVector3 = hang;
    if (s < 1) {
      const hand: IHumanMountRiderFree = free();
      point = AutoMovieEngineVector3.prepareLerp(hand.position, target)(s);
      rotation = AutoMovieEngineQuaternion.prepareSlerp(
        hand.rotation,
        turned,
      )(s);
      // The elbow leaves where the posture shows it, so a hand taken from or given back to its rest keeps its elbow's side at the end it is free.
      if (hand.pole !== undefined)
        bend = AutoMovieEngineVector3.prepareLerp(hand.pole, hang)(s);
    }
    const closing: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const bone of Object.keys(closed) as AutoMovieHumanoidBone[]) {
      // The fingers start as the posture shows them, so a hold that begins
      // mid-motion does not snap the hand to its relaxed shape.
      const from: readonly [number, number, number] = posture.joints[bone] ??
        relaxed[bone] ?? [0, 0, 0];
      const to: readonly [number, number, number] = closed[bone]!;
      closing[bone] = [
        from[0] + (to[0] - from[0]) * s,
        from[1] + (to[1] - from[1]) * s,
        from[2] + (to[2] - from[2]) * s,
      ];
    }
    return {
      arm: {
        point,
        rotation,
        bend,
        ...(contact === undefined ? {} : { contact }),
        planted: s >= 1,
      },
      fingers: closing,
    };
  };
}
