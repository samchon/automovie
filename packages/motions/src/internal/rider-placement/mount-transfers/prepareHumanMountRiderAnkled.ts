import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareAnkleRidePedalFoot } from "../../bicycle-transfers/prepareAnkleRidePedalFoot";
import { HUMAN_MOUNT_RIDER_ANKLING } from "./HUMAN_MOUNT_RIDER_ANKLING";
import { HUMAN_MOUNT_RIDER_KNEE } from "./HUMAN_MOUNT_RIDER_KNEE";

/**
 * A foot goal turned toes-down about its contact until its ankle is within
 * the leg's reach of the hip with the knee `KNEE` bent, no further than
 * `ANKLING`: a cyclist's ankle through the bottom of the stroke.
 * Parameter body: The body.
 * Parameter side: The foot.
 * Parameter goal: The foot's goal on its pedal.
 * Parameter hip: The hip joint, world metres.
 * Parameter level: The rotation a foot whose goal leaves its turn free stands
 * with: level, facing as the body does.
 * Returns: The goal, turned about the ball of the foot where the leg would
 * run short; the goal itself where it reaches.
 */
export function prepareHumanMountRiderAnkled(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  goal: IAutoMovieHumanLimbGoal,
  hip: IAutoMovieVector3,
  level: IAutoMovieQuaternion,
) => IAutoMovieHumanLimbGoal {
  return prepareAnkleRidePedalFoot(
    body,
    side,
    HUMAN_MOUNT_RIDER_KNEE,
    HUMAN_MOUNT_RIDER_ANKLING,
  );
}
