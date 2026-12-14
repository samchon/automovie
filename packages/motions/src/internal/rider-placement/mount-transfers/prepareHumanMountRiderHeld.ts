import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMountRider,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { HumanHandShape } from "../../hand-kinematics/presets/HumanHandShape";
import type { IHumanMountRiderFree } from "./IHumanMountRiderFree";
import { prepareHumanMountRiderGrip } from "./prepareHumanMountRiderGrip";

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
  const target = prepareHumanMountRiderGrip(body, side, elbowClearance);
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
    const arm: IAutoMovieHumanLimbGoal = target(posture, grip);
    if (s < 1) {
      const hand: IHumanMountRiderFree = free();
      arm.planted = false;
      arm.point = AutoMovieCoreVector3.prepareLerp(hand.position, arm.point)(s);
      arm.rotation = AutoMovieCoreQuaternion.prepareSlerp(
        hand.rotation,
        arm.rotation!,
      )(s);
      // The elbow leaves where the posture shows it, so a hand taken from or given back to its rest keeps its elbow's side at the end it is free.
      if (hand.pole !== undefined)
        arm.bend = AutoMovieCoreVector3.prepareLerp(hand.pole, arm.bend)(s);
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
      arm,
      fingers: closing,
    };
  };
}
