import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
} from "@automovie/interface";

import type { prepareArmRetry } from "../arm-trajectory/solver/prepareArmRetry";
import type { prepareTouchPartnerRest } from "../partner-contact/prepareTouchPartnerRest";
import type { IPartnerOverlap } from "./prepare-human-kept-reach-admission/IPartnerOverlap";
import type { prepareHumanKeptReachAdmission } from "./prepareHumanKeptReachAdmission";

/** The same partner at an action second for both planning and admission. */
export interface IHumanReachPartnerClearance {
  retry?: ReturnType<typeof prepareArmRetry>;
  at(
    t: number,
  ): ReturnType<ReturnType<ReturnType<typeof prepareTouchPartnerRest>>>;
  refine(
    goal: IAutoMovieHumanLimbGoal,
    pairs: readonly IPartnerOverlap[],
    time?: number,
  ): IAutoMovieHumanLimbGoal;
  admission(
    side: AutoMovieHumanSide,
  ): ReturnType<typeof prepareHumanKeptReachAdmission>;
}
