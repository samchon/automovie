import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";

/*
 * Keep the toes of each planted foot that bears on its toe's own socket at the
 * angles they had before a transition's offset.
 *
 * The contact is taken for the angle before the offset, and moving that joint
 * would move the held socket even after the ankle is placed again. The heel and
 * the ball of the foot ride the foot bone and need no such correction.
 * Round-off in local placement is let be.
 */
export function prepareBearPreparedToes(
  body: IAutoMovieMotionHumanBody,
): (
  plants: IAutoMovieMotionHumanPosture["limbs"],
  before: IAutoMovieMotionHumanPosture,
  offset: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanPosture {
  const feet: readonly IFoot[] = SIDES.filter(
    (side: AutoMovieHumanSide): boolean =>
      body.surfaces.sockets[side === "left" ? "toeLeft" : "toeRight"].bone ===
      `${side}Toes`,
  ).map(
    (side: AutoMovieHumanSide): IFoot => ({
      side,
      leg: `${side}Leg`,
      toes: `${side}Toes`,
      offset: prepareHumanFootOffset(body, side, "toe"),
    }),
  );
  return (
    plants: IAutoMovieMotionHumanPosture["limbs"],
    before: IAutoMovieMotionHumanPosture,
    offset: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => {
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...offset.joints,
    };
    for (const { leg, toes, offset: socket } of feet) {
      const held: readonly [number, number, number] | undefined =
        before.joints[toes];
      const goal: IAutoMovieHumanLimbGoal | undefined = plants[leg];
      if (
        held === undefined ||
        goal?.planted !== true ||
        goal.contact === undefined
      )
        continue;
      const toe: IAutoMovieVector3 = socket(held[0]);
      if (
        Math.hypot(
          toe.x - goal.contact.x,
          toe.y - goal.contact.y,
          toe.z - goal.contact.z,
        ) <= 1e-10
      )
        joints[toes] = held;
    }
    return { ...offset, joints };
  };
}

/*
 * A foot whose toe carries its own socket.
 */
interface IFoot {
  /* The side. */
  side: AutoMovieHumanSide;

  /* Its leg. */
  leg: "leftLeg" | "rightLeg";

  /* Its toes' bone. */
  toes: Extract<AutoMovieHumanoidBone, "leftToes" | "rightToes">;

  /* Where its toe's socket lies, at the toes' flexion. */
  offset: ReturnType<typeof prepareHumanFootOffset>;
}

/*
 * Both sides.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
