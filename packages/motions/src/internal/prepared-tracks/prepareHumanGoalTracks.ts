import { AutoMovieCoreKinematics } from "@automovie/core";
import type {
  AutoMovieHumanDigit,
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMoviePose,
} from "@automovie/interface";

import { motionHumanChannel } from "../action-channels/motionHumanChannel";
import { prepareHumanGoalJoint } from "../action-preparation/prepareHumanGoalJoint";
import { prepareHumanGoalLimb } from "../action-preparation/prepareHumanGoalLimb";
import { HUMAN_POSTURE_LIMBS } from "../body-kinematics/HUMAN_POSTURE_LIMBS";
import type { IHumanGoalKey } from "./IHumanGoalKey";
import type { IHumanShownGoalKey } from "./IHumanShownGoalKey";
import { prepareDisplayHumanGoalKey } from "./prepareDisplayHumanGoalKey";

/**
 * Fit the limb and digit goals of keyed postures into tracks.
 *
 * Each key is fitted once. Limb tracks retain the wrist or ankle frame,
 * swivel and twist in world or goal-bone coordinates. Digit tracks hold
 * the digit's bone angles.
 */
export function prepareHumanGoalTracks(
  context: IAutoMovieMotionHumanActionContext,
  keys: readonly IHumanGoalKey[],
  start: number,
  end: number,
  channels: readonly AutoMovieMotionHumanChannel[],
): IAutoMovieMotionHumanPreparedTrack[] {
  const first: IAutoMovieMotionHumanPosture = keys[0]!.posture;
  const limbs: readonly AutoMovieHumanLimb[] =
    (["leftLeg", "rightLeg", "leftArm", "rightArm"] as const).filter(
      (limb: AutoMovieHumanLimb): boolean =>
        channels.includes(limb) && first.limbs[limb] !== undefined,
    );
  const bones: readonly AutoMovieHumanoidBone[] =
    (Object.keys(first.digits ?? {}) as AutoMovieHumanDigit[])
      .flatMap((digit: AutoMovieHumanDigit): AutoMovieHumanoidBone[] =>
        AutoMovieCoreKinematics.humanoidDigitBones(digit),
      )
      .filter((bone: AutoMovieHumanoidBone): boolean => channels.includes(motionHumanChannel(bone)));
  if (limbs.length === 0 && bones.length === 0) return [];
  const requested: Set<AutoMovieHumanoidBone> = new Set(bones);
  for (const limb of limbs) {
    requested.add(context.body.chains[limb]!.chain.effector);
    const on: AutoMovieHumanoidBone | undefined = first.limbs[limb]!.on;
    if (on !== undefined) requested.add(on);
  }
  // Digits are fitted between the initial limb solve and the planted refit.
  // Any plant in that second pass can carry a requested frame indirectly.
  for (const { posture } of keys) {
    if (posture.digits === undefined) continue;
    for (const limb of HUMAN_POSTURE_LIMBS) {
      const goal: IAutoMovieHumanLimbGoal | undefined = posture.limbs[limb];
      if (goal?.planted && goal.on !== undefined) requested.add(goal.on);
    }
  }
  const display: (key: IHumanGoalKey) => IAutoMoviePose =
    prepareDisplayHumanGoalKey(context, [...requested]);
  const shown: readonly IHumanShownGoalKey[] = keys.map(
    (key: IHumanGoalKey): IHumanShownGoalKey => ({
      ...key,
      pose: display(key),
    }),
  );
  return [
    ...limbs.map(
      (limb: AutoMovieHumanLimb): IAutoMovieMotionHumanPreparedTrack =>
        prepareHumanGoalLimb(context, limb, first.limbs[limb]!.on, shown, start, end),
    ),
    ...bones.map(
      (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedTrack =>
        prepareHumanGoalJoint(bone, shown, start, end),
    ),
  ];
}
