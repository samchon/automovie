import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootPoint } from "../../dance-choreography/prepareHumanFootPoint";
import { HUMAN_MOUNT_PUSH_DORSAL } from "./HUMAN_MOUNT_PUSH_DORSAL";
import { HumanMountPushPitched } from "./HumanMountPushPitched";
import type { IHumanMountPushBend } from "./IHumanMountPushBend";
import type { IHumanMountPushPitch } from "./IHumanMountPushPitch";
import { prepareHumanMountPushBend } from "./prepareHumanMountPushBend";
import { prepareHumanMountPushPitch } from "./prepareHumanMountPushPitch";

/**
 * A foot that bears nothing, or is only taking weight, with its toes turned
 * down about its ball where its shank, bent in the knee's own plane about the
 * goal's pole, would bend its ankle past `DORSAL`, until the ankle, the knee
 * following it, is bent past `DORSAL` by only `1 - weight` of that excess
 * (`pitch`): so the ball, not the ankle, comes onto a rest, and the heel
 * lowers about that ball as the weight eases out.
 * Parameter body: The body.
 * Parameter side: The leg.
 * Returns: The goal with the foot turned down, or as it was, for the hip
 * joint in world metres, the leg's goal with its foot as placed, and the
 * weight, 1 for a foot that bears nothing, easing to 0 as it takes weight.
 */
export function prepareHumanMountPushTip(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  hip: IAutoMovieVector3,
  goal: IAutoMovieHumanLimbGoal,
  weight: number,
) => IAutoMovieHumanLimbGoal {
  const bend: ReturnType<typeof prepareHumanMountPushBend> = prepareHumanMountPushBend(
    body,
  );
  const ballOf: ReturnType<ReturnType<typeof prepareHumanFootPoint>> =
    prepareHumanFootPoint(body, side, "ball")();
  const pitch: ReturnType<typeof prepareHumanMountPushPitch> =
    prepareHumanMountPushPitch(body);
  return (
    hip: IAutoMovieVector3,
    goal: IAutoMovieHumanLimbGoal,
    weight: number,
  ): IAutoMovieHumanLimbGoal => {
    if (goal.rotation === undefined) return goal;
    const bent: IHumanMountPushBend | null = bend(
      hip,
      goal.point,
      goal.bend,
      goal.rotation,
    );
    const excess: number =
    bent === null ? 0 : weight * (bent.dorsiflexion - HUMAN_MOUNT_PUSH_DORSAL);
    if (bent === null || excess <= 0) return goal;
    const ball: IAutoMovieVector3 = ballOf({
      ankle: goal.point,
      rotation: goal.rotation,
    });
    const turn: IHumanMountPushPitch | null = pitch(
      hip,
      goal.point,
      goal.bend,
      goal.rotation,
      ball,
      bent.dorsiflexion - excess,
    );
    return turn === null
      ? goal
      : HumanMountPushPitched(goal, goal.rotation, ball, turn);
  };
}
