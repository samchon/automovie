import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanDigit,
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareDisplayHumanGoalKey } from "./prepareDisplayHumanGoalKey";
import { prepareHumanGoalJoint } from "../action-preparation/prepareHumanGoalJoint";
import { prepareHumanGoalLimb } from "../action-preparation/prepareHumanGoalLimb";
import type { IHumanGoalKey } from "./IHumanGoalKey";
import type { IHumanShownGoalKey } from "./IHumanShownGoalKey";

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
): IAutoMovieMotionHumanPreparedTrack[] {
  const display: (key: IHumanGoalKey) => IAutoMoviePose =
    prepareDisplayHumanGoalKey(context);
  const shown: readonly IHumanShownGoalKey[] = keys.map(
    (key: IHumanGoalKey): IHumanShownGoalKey => ({
      ...key,
      pose: display(key),
    }),
  );
  const first: IAutoMovieMotionHumanPosture = keys[0]!.posture;
  return [
    ...(["leftLeg", "rightLeg", "leftArm", "rightArm"] as const).flatMap(
      (limb: AutoMovieHumanLimb): IAutoMovieMotionHumanPreparedTrack[] => {
        const goal: IAutoMovieHumanLimbGoal | undefined = first.limbs[limb];
        return goal === undefined
          ? []
          : [prepareHumanGoalLimb(context, limb, goal.on, shown, start, end)];
      },
    ),
    ...(Object.keys(first.digits ?? {}) as AutoMovieHumanDigit[]).flatMap(
      (digit: AutoMovieHumanDigit): IAutoMovieMotionHumanPreparedTrack[] =>
        AutoMovieEngineKinematics.humanoidDigitBones(digit).map(
          (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedTrack =>
            prepareHumanGoalJoint(bone, shown, start, end),
        ),
    ),
  ];
}
