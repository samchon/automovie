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
export function prepareHumanBoardHandoverStill(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBoard>,
  hand: IAutoMovieMotionHumanBoard.IHand,
  boarding: (t: number) => IAutoMovieMotionHumanPosture,
): (time: number, holds: readonly HumanBoardHandover.IHold[]) => boolean {
  const other: IAutoMovieMotionHumanPerformerReader = context.performer(
    hand.partner!,
  );
  const segments: readonly AutoMovieHumanoidBone[] = humanAuditModelSegments(
    other.body,
  );
  const colliders: ReturnType<typeof prepareHumanCollidersPlaced> =
    prepareHumanCollidersPlaced(other.body, segments);
  const rests: Record<AutoMovieHumanSide, IAutoMovieMotionHumanArmAngles.IAngles> =
    {
      left: humanArmAnglesAngles(context.entry.pose, "left"),
      right: humanArmAnglesAngles(context.entry.pose, "right"),
    };
  return (
    time: number,
    holds: readonly HumanBoardHandover.IHold[],
  ): boolean => {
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
          boarding(time),
        ),
      ).pose,
      // The hand-over asks with the first hand alone or with both, the other
      // on the opposite side (`HumanBoardHandover.plan`), so no two holds
      // share a hand.
      holds.map(
        (held: HumanBoardHandover.IHold): AutoMovieHumanoidBone =>
          held.side === "left" ? "leftHand" : "rightHand",
      ),
    );
    if (
      holds.some(
        (held: HumanBoardHandover.IHold): boolean =>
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
      colliders(other.bones(context.offset + time, segments));
    return humanArmPlannedStands(
      context.body,
      {
        seconds: time,
        carries: holds.map(
          (
            held: HumanBoardHandover.IHold,
          ): IAutoMovieMotionHumanArmPlanned.IPlanned => ({
            side: held.side,
            rest: rests[held.side],
            weight: (): number => 1,
            goal: (
              _posture: IAutoMovieMotionHumanPosture,
              t: number,
            ): IAutoMovieHumanLimbGoal => {
              const reached: IAutoMovieMotionHumanPosture =
                HumanUnseatPose.reach(
                  boarding(t),
                  held.side,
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
      boarding,
    );
  };
}
