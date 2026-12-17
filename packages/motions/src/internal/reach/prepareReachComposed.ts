import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { prepareDisplayHumanPosture } from "../body-kinematics/prepareDisplayHumanPosture";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareHumanFrameLimbPlacePosture } from "../reference-frames/prepareHumanFrameLimbPlacePosture";

/**
 * Whether the arm's own trajectory already places its wrist, at a goal's
 * second, where a composed posture shows the arm's hand, and so needs no body
 * recourse for that goal: the posture beneath as it stands, or, for a goal on
 * the arm's own hang place, that posture with the arm hung as the place holds
 * it.
 *
 * The wrist the trajectory emits there (`emitted`, its point and rotation) is
 * compared with the hand bone on the displayed composed posture: it must lie
 * there within `REFINEMENT` and be turned as the bone within
 * `REFINEMENT_ANGLE`, so the arm is read meeting the goal in a configuration
 * the body already shows, not assumed to. A goal that authors its own margin,
 * a hand effector of the other side, a held effector this hand does not hold,
 * and an emitted wrist with no rotation or attached to a bone are never met
 * here.
 */
export function prepareReachComposed(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): (
  goal: IAutoMovieMotionHumanEffectorGoal,
  posture: IAutoMovieMotionHumanPosture,
  emitted: IAutoMovieHumanLimbGoal,
) => boolean {
  const index: number =
    side === "left"
      ? AutoMovieCoreBoneIndex.leftHand
      : AutoMovieCoreBoneIndex.rightHand;
  const display: ReturnType<typeof prepareDisplayHumanPosture> =
    prepareDisplayHumanPosture(context.body, context.entry.pose);
  const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(
    context.body,
    [side === "left" ? "leftHand" : "rightHand"],
  );
  let hung: ReturnType<typeof prepareHumanFrameLimbPlacePosture> | undefined;
  return (
    goal: IAutoMovieMotionHumanEffectorGoal,
    posture: IAutoMovieMotionHumanPosture,
    emitted: IAutoMovieHumanLimbGoal,
  ): boolean => {
    if (goal.margin !== undefined) return false;
    const effector: IAutoMovieMotionHumanEffectorGoal["effector"] = goal.effector;
    if (effector.type === "hand" && effector.side !== side) return false;
    if (effector.type === "held" && context.entry.holds[side] !== effector.prop)
      return false;
    if (emitted.rotation === undefined || emitted.on !== undefined)
      return false;
    const own: boolean =
      goal.target.type === "place" &&
      goal.target.name === "hang" &&
      goal.target.side === side &&
      (goal.target.limb ?? "arm") === "arm";
    if (own)
      hung ??=
        prepareHumanFrameLimbPlacePosture(context, "hang", side, "arm", 0);
    const composed: readonly IAutoMovieMotionHumanPosture[] = own
      ? [posture, hung!(posture)]
      : [posture];
    return composed.some((shown: IAutoMovieMotionHumanPosture): boolean => {
      const hand: IAutoMovieResolvedBone | undefined = bones(display(shown))[index];
      return (
        hand !== undefined &&
        AutoMovieCoreVector3.distance(hand.worldPosition, emitted.point) <=
          AutoMovieCoreFilmTolerance.REFINEMENT &&
        (AutoMovieCoreQuaternion.angle(hand.worldRotation, emitted.rotation!) * 180) /
          Math.PI <=
          AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE
      );
    });
  };
}
