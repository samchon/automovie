import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBoard,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareHumanArmAnglesAngles } from "../../compose/internal/prepareHumanArmAnglesAngles";
import {
  prepareHumanArmPlannedStands,
} from "../../compose/internal/prepareHumanArmPlannedStands";
import { humanAuditModelSegments } from "../../posture/internal/humanAuditModelSegments";
import { prepareHumanCollidersPlaced } from "../../posture/internal/prepareHumanCollidersPlaced";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import type { IHumanBoardHandoverHold } from "./HumanBoardHandover";
import { prepareHumanUnseatPoseReach } from "../rider-placement/equestrian/HumanUnseatPose";

/*
 * Whether a boarding holds a set of hands on a partner at a second: the holds
 * as the plan's posture writes a hand on the partner (the hand reached to its
 * point on the boarding, the partner's body as the audit's one model segments
 * it the rests the arm keeps clear of), admitted by the arm trajectory's own still
 * problem there (`humanArmPlannedStands`) once the boarding's
 * own arm fit lays every hand on its point.
 * Parameter context: The boarding's context.
 * Parameter hand: The holding hand, on a partner.
 * Parameter boarding: The boarding body without its holding hand, by local second.
 * Returns: The test the hand-over planner asks of its holds.
 */
export function prepareHumanBoardHandoverStill(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBoard>,
  hand: IAutoMovieMotionHumanBoard.IHand,
  boarding: (t: number) => IAutoMovieMotionHumanPosture,
): (t: number, holds: readonly IHumanBoardHandoverHold[]) => boolean {
  const other: IAutoMovieMotionHumanPerformerReader = context.performer(
    hand.partner!,
  );
  const segments: readonly AutoMovieHumanoidBone[] = humanAuditModelSegments(
    other.body,
  );
  const colliders: ReturnType<typeof prepareHumanCollidersPlaced> =
    prepareHumanCollidersPlaced(other.body, segments);
  const partnerBones = other.prepareBones(segments);
  const rests: Record<AutoMovieHumanSide, IAutoMovieMotionHumanArmAngles.IAngles> =
    {
      left: prepareHumanArmAnglesAngles("left")(context.entry.pose),
      right: prepareHumanArmAnglesAngles("right")(context.entry.pose),
    };
  const reaches: Record<
    AutoMovieHumanSide,
    ReturnType<typeof prepareHumanUnseatPoseReach>
  > = {
    left: prepareHumanUnseatPoseReach("left"),
    right: prepareHumanUnseatPoseReach("right"),
  };
  // The hand-over asks with the first hand alone or with both, the other on
  // the opposite side (`HumanBoardHandover.plan`), so no two holds share a
  // hand: the bones its holds fit are the first hand's, or the first hand's
  // and the other's.
  const first: AutoMovieHumanoidBone =
    hand.side === "left" ? "leftHand" : "rightHand";
  const second: AutoMovieHumanoidBone =
    hand.side === "left" ? "rightHand" : "leftHand";
  const alone: ReturnType<typeof preparePoseBones> = preparePoseBones(
    context.body,
    [first],
  );
  const both: ReturnType<typeof preparePoseBones> = preparePoseBones(
    context.body,
    [first, second],
  );
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(context.body);
  return (
    t: number,
    holds: readonly IHumanBoardHandoverHold[],
  ): boolean => {
    // A hand the boarding's own arm fit cannot lay on its point is
    // not held there by any trajectory, so the still problem, which
    // fails slowly through all its starts, is not asked (a necessary
    // condition tested first, as the planner tests its hold before
    // its trajectory).
    const fitted: IAutoMovieResolvedBones = (holds.length === 1 ? alone : both)(
      resolve(
        holds.reduce(
          (
            posture: IAutoMovieMotionHumanPosture,
            held: IHumanBoardHandoverHold,
          ): IAutoMovieMotionHumanPosture =>
            reaches[held.side](posture, held.point, 1),
          boarding(t),
        ),
      ).pose,
    );
    if (
      holds.some(
        (held: IHumanBoardHandoverHold): boolean =>
          AutoMovieEngineVector3.distance(
            fitted[
              held.side === "left"
                ? AutoMovieEngineBoneIndex.leftHand
                : AutoMovieEngineBoneIndex.rightHand
            ]!.worldPosition,
            held.point,
          ) > AutoMovieEngineFilmTolerance.SELF,
      )
    )
      return false;
    const resting: ReturnType<ReturnType<typeof prepareHumanCollidersPlaced>> =
      colliders(partnerBones(context.offset + t));
    return prepareHumanArmPlannedStands(
      context.body,
      {
        time: t,
        carries: holds.map(
          (
            held: IHumanBoardHandoverHold,
          ): IAutoMovieMotionHumanArmPlanned.IPlanned => ({
            side: held.side,
            rest: rests[held.side],
            weight: (): number => 1,
            goal: (
              _posture: IAutoMovieMotionHumanPosture,
              armT: number,
            ): IAutoMovieHumanLimbGoal => {
              const reached: IAutoMovieMotionHumanPosture = reaches[held.side](
                boarding(armT),
                held.point,
                1,
              );
              return {
                ...(held.side === "left"
                  ? reached.limbs.leftArm!
                  : reached.limbs.rightArm!),
                rests: resting,
              };
            },
          }),
        ),
      },
    )(boarding);
  };
}
