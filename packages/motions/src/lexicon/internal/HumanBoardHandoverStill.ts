import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBoard,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { humanArmAnglesAngles } from "../../compose/internal/AutoMovieMotionHumanArmAngles";
import { humanArmPlannedStands } from "../../compose/internal/AutoMovieMotionHumanArmPlanned";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import type { HumanBoardHandover } from "./HumanBoardHandover";
import { HumanUnseatPose } from "./HumanUnseatPose";
import { prepareHumanCollidersPlaced } from "../../posture/internal/prepareHumanCollidersPlaced";
import { humanAuditModelSegments } from "../../posture/internal/humanAuditModelSegments";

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
export function HumanBoardHandoverStill(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBoard>,
  hand: IAutoMovieMotionHumanBoard.IHand,
  boarding: (time: number) => IAutoMovieMotionHumanPosture,
): (t: number, holds: readonly HumanBoardHandover.IHold[]) => boolean {
  return (t: number, holds: readonly HumanBoardHandover.IHold[]): boolean => {
    // A hand the boarding's own arm fit cannot lay on its point is
    // not held there by any trajectory, so the still problem, which
    // fails slowly through all its starts, is not asked (a necessary
    // condition tested first, as the planner tests its hold before
    // its trajectory).
    const fitted: IAutoMovieResolvedBones = poseBones(
      context.body,
      resolveHumanPosture(
        context.body,
        holds.reduce(
          (
            posture: IAutoMovieMotionHumanPosture,
            held: HumanBoardHandover.IHold,
          ): IAutoMovieMotionHumanPosture =>
            HumanUnseatPose.reach(posture, held.side, held.point, 1),
          boarding(t),
        ),
      ).pose,
      holds
        .map(
          (held: HumanBoardHandover.IHold): AutoMovieHumanoidBone =>
            `${held.side}Hand`,
        )
        .filter(
          (
            value: AutoMovieHumanoidBone,
            at: number,
            list: readonly AutoMovieHumanoidBone[],
          ): boolean => list.indexOf(value) === at,
        ),
    );
    if (
      holds.some(
        (held: HumanBoardHandover.IHold): boolean =>
          AutoMovieEngineVector3.distance(
            fitted[AutoMovieEngineBoneIndex[`${held.side}Hand`]]!.worldPosition,
            held.point,
          ) > AutoMovieEngineFilmTolerance.SELF,
      )
    )
      return false;
    const other: IAutoMovieMotionHumanPerformerReader = context.performer(
      hand.partner!,
    );
    const resting: ReturnType<ReturnType<typeof prepareHumanCollidersPlaced>> =
      prepareHumanCollidersPlaced(
        other.body,
        humanAuditModelSegments(other.body),
      )(other.bones(context.start + t, humanAuditModelSegments(other.body)));
    return humanArmPlannedStands(
      context.body,
      {
        seconds: t,
        carries: holds.map(
          (
            held: HumanBoardHandover.IHold,
          ): IAutoMovieMotionHumanArmPlanned.IPlanned => ({
            side: held.side,
            rest: humanArmAnglesAngles(context.entry.pose, held.side),
            weight: (): number => 1,
            goal: (
              _posture: IAutoMovieMotionHumanPosture,
              seconds: number,
            ): IAutoMovieHumanLimbGoal => ({
              ...HumanUnseatPose.reach(
                boarding(seconds),
                held.side,
                held.point,
                1,
              ).limbs[`${held.side}Arm`]!,
              rests: resting,
            }),
          }),
        ),
      },
      (seconds: number): IAutoMovieMotionHumanPosture => boarding(seconds),
    );
  };
}
