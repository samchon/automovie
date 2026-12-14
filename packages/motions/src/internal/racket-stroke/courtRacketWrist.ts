import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import {
  prepareOffset as humanHandPrepareOffset,
} from "../hand-placement/human-hand/prepareOffset";
import {
  prepareStrikingHeldGoal,
} from "../striking-held/prepareStrikingHeldGoal";
import {
  prepareStrikingHeldHand,
} from "../striking-held/prepareStrikingHeldHand";
import {
  prepareResolveHumanTrunk,
} from "../trunk-pose/prepareResolveHumanTrunk";
import type {
  CourtRacketWristContext,
} from "./court-racket-wrist/CourtRacketWristContext";
import type {
  CourtRacketWristHand,
} from "./court-racket-wrist/CourtRacketWristHand";
import type { IRacketWrist } from "./court-racket-wrist/IRacketWrist";

/** Fit the contact wrist and recover the entry grip in the current chest frame. */
export function courtRacketWrist(
  context: Pick<IAutoMovieMotionHumanActionContext, CourtRacketWristContext>,
  tool: IAutoMovieMotionHumanStrikingHeld.ITool,
  axis: IAutoMovieVector3,
  face: IAutoMovieVector3,
  bend: IAutoMovieVector3,
): IRacketWrist {
  const hand: CourtRacketWristHand = `${tool.side}Hand`;
  const bones: IAutoMovieResolvedBones = preparePoseBones(context.body, [
    hand,
    "chest",
  ])(context.entry.pose);
  const entryHand: IAutoMovieResolvedBone =
    bones[AutoMovieCoreBoneIndex[hand]]!;
  const entryChest: IAutoMovieResolvedBone =
    bones[AutoMovieCoreBoneIndex.chest]!;
  const inverse: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    entryChest.worldRotation,
  );
  const inChest: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    inverse,
    AutoMovieCoreVector3.subtract(
      entryHand.worldPosition,
      entryChest.worldPosition,
    ),
  );
  const wristRotation: IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.multiply(inverse, entryHand.worldRotation);
  const chest: readonly "chest"[] = ["chest"];
  const impact: IAutoMovieMotionHumanStrikingHeld.IHandFrame =
    prepareStrikingHeldHand(
      tool,
      0,
      axis,
      face,
    )(AutoMovieCoreVector3.create(0, 0, 0));
  const fit: ReturnType<typeof prepareStrikingHeldGoal> =
    prepareStrikingHeldGoal(context, tool, 0);
  const grip: IAutoMovieVector3 = humanHandPrepareOffset(
    context.body,
    tool.side,
    "grip",
  )().point;
  const trunk: ReturnType<typeof prepareResolveHumanTrunk> =
    prepareResolveHumanTrunk(context.body, chest);
  const approach: ReturnType<typeof AutoMovieCoreQuaternion.prepareSlerp> =
    AutoMovieCoreQuaternion.prepareSlerp(
      entryHand.worldRotation,
      impact.rotation,
    );
  return {
    faceOffset: AutoMovieCoreVector3.scale(fit(impact, bend).point, -1),
    goal: (
      posture: IAutoMovieMotionHumanPosture,
      wrist: IAutoMovieVector3,
      alignment: number,
      recovery: number,
    ): IAutoMovieHumanLimbGoal => {
      let rotation: IAutoMovieQuaternion;
      let point: IAutoMovieVector3 = wrist;
      if (recovery > 0) {
        const current: IAutoMovieResolvedBone =
          trunk(posture)[AutoMovieCoreBoneIndex.chest]!;
        const from: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
          current.worldRotation,
          wristRotation,
        );
        point = AutoMovieCoreVector3.prepareLerp(
          wrist,
          AutoMovieCoreVector3.add(
            current.worldPosition,
            AutoMovieCoreQuaternion.rotateVector(
              current.worldRotation,
              inChest,
            ),
          ),
        )(recovery);
        rotation = AutoMovieCoreQuaternion.prepareSlerp(
          from,
          impact.rotation,
        )(alignment);
      } else rotation = approach(alignment);
      return fit(
        {
          point: AutoMovieCoreVector3.add(
            point,
            AutoMovieCoreQuaternion.rotateVector(rotation, grip),
          ),
          rotation,
        },
        bend,
      );
    },
  };
}
