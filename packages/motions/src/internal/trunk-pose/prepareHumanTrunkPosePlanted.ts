import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import {
  prepareLiveHumanLegGoal as prepareHumanLegGoal,
} from "../../compose/internal/prepareLiveHumanLegGoal";

/*
 * A posture with legs planted on given feet: each named leg a planted goal on
 * its foot's placement, its knee hinted over the foot from the posture's
 * root, so lowering the root bends the knee instead of carrying the foot down
 * with it.
 * Parameter body: The body.
 * Parameter legs: The legs planted.
 * Returns: The reader of both foot placements and a posture, whose root
 * carries the knees' rest places, with the planted legs' goals.
 */
export function prepareHumanTrunkPosePlanted(
  body: IAutoMovieMotionHumanBody,
  legs: readonly AutoMovieHumanSide[],
): (
  feet: Readonly<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>
  >,
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanPosture {
  const plants: readonly ((
    feet: Readonly<
      Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>
    >,
    posture: IAutoMovieMotionHumanPosture,
  ) => Pick<IAutoMovieMotionHumanPosture["limbs"], "leftLeg" | "rightLeg">)[] =
    legs.map((side: AutoMovieHumanSide) => {
      const goal: ReturnType<typeof prepareHumanLegGoal> = prepareHumanLegGoal(
        body,
        side,
      );
      return side === "left"
        ? (feet, posture) => ({
            leftLeg: goal(posture, feet.left, true),
          })
        : (feet, posture) => ({
            rightLeg: goal(posture, feet.right, true),
          });
    });
  return (feet, posture): IAutoMovieMotionHumanPosture => ({
    ...posture,
    limbs: plants.reduce(
      (
        limbs: IAutoMovieMotionHumanPosture["limbs"],
        plant,
      ): IAutoMovieMotionHumanPosture["limbs"] => ({
        ...limbs,
        ...plant(feet, posture),
      }),
      posture.limbs,
    ),
  });
}
