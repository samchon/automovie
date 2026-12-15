import { AutoMovieCoreKinematics } from "@automovie/core";
import type {
  AutoMovieHumanDigit,
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMoviePose,
} from "@automovie/interface";

import { motionHumanChannel } from "../action-channels/motionHumanChannel";
import { prepareHumanGoalJoint } from "../action-preparation/prepareHumanGoalJoint";
import { prepareHumanGoalLimb } from "../action-preparation/prepareHumanGoalLimb";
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
  const display: (key: IHumanGoalKey) => IAutoMoviePose =
    prepareDisplayHumanGoalKey(context, [
      ...bones,
      ...limbs.flatMap((limb: AutoMovieHumanLimb): AutoMovieHumanoidBone[] => {
        const on: AutoMovieHumanoidBone | undefined = first.limbs[limb]!.on;
        const effector: AutoMovieHumanoidBone = context.body.chains[limb]!.chain.effector;
        return on === undefined ? [effector] : [effector, on];
      }),
    ]);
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
