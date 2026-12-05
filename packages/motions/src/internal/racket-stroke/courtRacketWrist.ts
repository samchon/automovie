import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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

import { prepareResolveHumanTrunk } from "../trunk-pose/prepareResolveHumanTrunk";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareStrikingHeldGoal } from "../striking-held/prepareStrikingHeldGoal";
import { prepareStrikingHeldHand } from "../striking-held/prepareStrikingHeldHand";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";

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
    bones[AutoMovieEngineBoneIndex[hand]]!;
  const entryChest: IAutoMovieResolvedBone =
    bones[AutoMovieEngineBoneIndex.chest]!;
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    entryChest.worldRotation,
  );
  const inChest: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    inverse,
    AutoMovieEngineVector3.subtract(
      entryHand.worldPosition,
      entryChest.worldPosition,
    ),
  );
  const wristRotation: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.multiply(inverse, entryHand.worldRotation);
  const chest: readonly "chest"[] = ["chest"];
  const impact: IAutoMovieMotionHumanStrikingHeld.IHandFrame =
    prepareStrikingHeldHand(
      tool,
      0,
      axis,
      face,
    )(AutoMovieEngineVector3.create(0, 0, 0));
  const fit: ReturnType<typeof prepareStrikingHeldGoal> =
    prepareStrikingHeldGoal(context, tool, 0);
  const grip: IAutoMovieVector3 = humanHandPrepareOffset(
    context.body,
    tool.side,
    "grip",
  )().point;
  const trunk: ReturnType<typeof prepareResolveHumanTrunk> =
    prepareResolveHumanTrunk(context.body, chest);
  const approach: ReturnType<typeof AutoMovieEngineQuaternion.prepareSlerp> =
    AutoMovieEngineQuaternion.prepareSlerp(
      entryHand.worldRotation,
      impact.rotation,
    );
  return {
    faceOffset: AutoMovieEngineVector3.scale(fit(impact, bend).point, -1),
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
          trunk(posture)[AutoMovieEngineBoneIndex.chest]!;
        const from: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
          current.worldRotation,
          wristRotation,
        );
        point = AutoMovieEngineVector3.prepareLerp(
          wrist,
          AutoMovieEngineVector3.add(
            current.worldPosition,
            AutoMovieEngineQuaternion.rotateVector(
              current.worldRotation,
              inChest,
            ),
          ),
        )(recovery);
        rotation = AutoMovieEngineQuaternion.prepareSlerp(
          from,
          impact.rotation,
        )(alignment);
      } else rotation = approach(alignment);
      return fit(
        {
          point: AutoMovieEngineVector3.add(
            point,
            AutoMovieEngineQuaternion.rotateVector(rotation, grip),
          ),
          rotation,
        },
        bend,
      );
    },
  };
}

/**
 * The racket face at contact and the grip-preserving goal on a wrist path.
 */
interface IRacketWrist {
  /**
   * World displacement from the wrist to the face at the contact orientation.
   */
  readonly faceOffset: IAutoMovieVector3;
  /**
   * Fit the strike approach and carry the entry wrist with the moving chest
   * during recovery.
   */
  readonly goal: (
    posture: IAutoMovieMotionHumanPosture,
    wrist: IAutoMovieVector3,
    alignment: number,
    recovery: number,
  ) => IAutoMovieHumanLimbGoal;
}

/**
 * The alternatives of `CourtRacketWristHand`'s site.
 */
type CourtRacketWristHand = "rightHand" | "leftHand";

/**
 * The alternatives of `CourtRacketWristContext`'s site.
 */
type CourtRacketWristContext = "body" | "entry";
