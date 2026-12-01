import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFootOffset } from "../../posture/internal/humanFootOffset";

/*
 * Keep the toes of each planted foot that bears on its toe's own socket at the
 * angles its goal was closed with, under a transition's offsets.
 *
 * The contact is taken for the angle before the offset, and moving that joint
 * would move the held socket even after the ankle is placed again. The heel and
 * the ball of the foot ride the foot bone and need no such correction.
 * Round-off in local placement is let be.
 */
export function bearPreparedToes(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  plants: IAutoMovieMotionHumanPosture["limbs"],
  toes: Record<
    "leftToes" | "rightToes",
    readonly [number, number, number] | undefined
  >,
): void {
  for (const side of SIDES) {
    const held: readonly [number, number, number] | undefined =
      toes[`${side}Toes`];
    const goal: IAutoMovieHumanLimbGoal | undefined = plants[`${side}Leg`];
    if (
      held === undefined ||
      goal?.contact === undefined ||
      body.surfaces.sockets[side === "left" ? "toeLeft" : "toeRight"].bone !==
        `${side}Toes`
    )
      continue;
    const toe: IAutoMovieVector3 = humanFootOffset(body, side, "toe", held[0]);
    if (
      Math.hypot(
        toe.x - goal.contact.x,
        toe.y - goal.contact.y,
        toe.z - goal.contact.z,
      ) <= 1e-10
    )
      posture.joints[`${side}Toes`] = held;
  }
}

/*
 * Both sides.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
