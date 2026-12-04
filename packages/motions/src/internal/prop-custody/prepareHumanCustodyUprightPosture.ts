import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareHumanCustodyUpright } from "../../compose/internal/prepareHumanCustodyUpright";

/*
 * A posture with the hand's arm goal kept upright, when the arm is goal-led.
 */
export function prepareHumanCustodyUprightPosture(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  offset: IAutoMovieRigidTransform,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture {
  const upright: (goal: IAutoMovieHumanLimbGoal) => IAutoMovieHumanLimbGoal =
    prepareHumanCustodyUpright(body, side, offset);
  return side === "left"
    ? (posture: IAutoMovieMotionHumanPosture): IAutoMovieMotionHumanPosture =>
        posture.limbs.leftArm === undefined
          ? posture
          : {
              ...posture,
              limbs: {
                ...posture.limbs,
                leftArm: upright(posture.limbs.leftArm),
              },
            }
    : (posture: IAutoMovieMotionHumanPosture): IAutoMovieMotionHumanPosture =>
        posture.limbs.rightArm === undefined
          ? posture
          : {
              ...posture,
              limbs: {
                ...posture.limbs,
                rightArm: upright(posture.limbs.rightArm),
              },
            };
}
