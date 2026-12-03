import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionHumanHeld } from "../../compose/internal/motionHumanHeld";
import { prepareResolveHumanTrunk } from "../../compose/internal/prepareResolveHumanTrunk";
import { HumanHand } from "../../posture/internal/HumanHand";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { StrikingHeld } from "../../striking/internal/StrikingHeld";
import { StrikingHeldFrame } from "../../striking/internal/StrikingHeldFrame";
import { StrikingHeldGoal } from "../../striking/internal/StrikingHeldGoal";
import { prepareHumanHeldPoint } from "../../compose/internal/prepareHumanHeldPoint";

/*
 * Orient a held racket at the strike and recover the actual entry wrist,
 * rigidly carried by the current chest. The grip remains fixed to the hand.
 * Parameter context: The body and its displayed entry pose.
 * Parameter tool: The already held racket, with face and longitudinal axis.
 * Parameter axis: The world direction of the racket's long axis at contact.
 * Parameter face: The world face normal at contact.
 * Parameter bend: The arm fit's world-space elbow hint.
 * Returns: The contact offset and a goal reader for the wrist path.
 */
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
    StrikingHeld.prepareHand(
      tool,
      0,
      axis,
      face,
    )(AutoMovieEngineVector3.create(0, 0, 0));
  const fit: ReturnType<typeof StrikingHeldGoal.prepare> =
    StrikingHeldGoal.prepare(context, tool, 0);
  const grip: IAutoMovieVector3 = HumanHand.prepareOffset(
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
/*
 * Reads a racket's actual held frame for wrist fitting.
 */
export namespace courtRacketWrist {
  /*
   * Read the finite face point and orient it by the racket's perpendicular face
   * and long axes.
   * Parameter context: The entering holds and prop readers for this performer.
   * Parameter side: The hitting hand.
   * Parameter implement: The racket subject already held by that hand.
   * Returns: The face point, working normal and shaft direction in the retained
   * grip frame.
   * When the racket is absent from the hand or lacks the
   * named affordances.
   */
  export function read(
    context: IAutoMovieMotionHumanActionContext,
    side: AutoMovieHumanSide,
    implement: string,
  ): IAutoMovieMotionHumanStrikingHeld.ITool {
    const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
      context,
      side,
      implement,
    );
    const tool: IAutoMovieMotionHumanStrikingHeld.ITool =
      StrikingHeldFrame.read(held, {
        tip: "face",
        edge: "face",
        from: "grip",
      });
    const point: ReturnType<typeof prepareHumanHeldPoint> =
      prepareHumanHeldPoint(held);
    return {
      ...tool,
      axis: point("sweetSpot").direction,
      edge: point("face").direction,
    };
  }
}

/*
 * The racket face at contact and the grip-preserving goal on a wrist path.
 */
interface IRacketWrist {
  /*
   * World displacement from the wrist to the face at the contact orientation.
   */
  readonly faceOffset: IAutoMovieVector3;
  /*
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

/*
 * The alternatives of `CourtRacketWristHand`'s site.
 */
type CourtRacketWristHand = "rightHand" | "leftHand";

/*
 * The alternatives of `CourtRacketWristContext`'s site.
 */
type CourtRacketWristContext = "body" | "entry";
