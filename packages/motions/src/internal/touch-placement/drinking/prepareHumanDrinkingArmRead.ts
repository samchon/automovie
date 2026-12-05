import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareIsHumanArmAlone } from "../../arm-trajectory/kinematics/prepareIsHumanArmAlone";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import type { HumanDrinkingArmSelectReference } from "./HumanDrinkingArmSelectReference";
import type { IHumanDrinkingArmObservation } from "./IHumanDrinkingArmObservation";
import { prepareHumanDrinkingArm } from "../../body-kinematics/prepareHumanDrinkingArm";

/**
 * Prepare actual arm observations for one synchronous unchanged-body search,
 * on the posture the search is on, given where its first goal is tried.
 *
 * The posture's limbs are fitted legs first and this arm last when the other
 * arm has no goal and no other limb's goal rides this arm; the rest of the body
 * is then the same for every goal tried on one posture, so it is posed once
 * without this arm and only the arm is fitted on it, as the posture solve fits
 * it. The referred fit's reference is the same posture's solve of the
 * unreferred goal, so it is that one arm fit on the same base too.
 */
export function prepareHumanDrinkingArmRead(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  posture: IAutoMovieMotionHumanPosture,
) => (
  goal: IAutoMovieHumanLimbGoal,
  referred: boolean,
  axis?: IAutoMovieVector3,
  select?: HumanDrinkingArmSelectReference,
) => IHumanDrinkingArmObservation {
  const read: ReturnType<typeof prepareHumanDrinkingArm> =
    prepareHumanDrinkingArm(body, side);
  const alone: (limbs: IAutoMovieMotionHumanPosture["limbs"]) => boolean =
    prepareIsHumanArmAlone(side);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  // Read only where the other arm has no goal.
  function base(posture: IAutoMovieMotionHumanPosture): IAutoMoviePose {
    const { leftArm, rightArm, ...limbs } = posture.limbs;
    return resolve({ ...posture, limbs }).pose;
  }
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): ((
    goal: IAutoMovieHumanLimbGoal,
    referred: boolean,
    axis?: IAutoMovieVector3,
    select?: HumanDrinkingArmSelectReference,
  ) => IHumanDrinkingArmObservation) =>
    read(posture, alone(posture.limbs) ? base(posture) : undefined);
}
