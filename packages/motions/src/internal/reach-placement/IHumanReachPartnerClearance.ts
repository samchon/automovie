import type { AutoMovieHumanSide } from "@automovie/interface";

import type { prepareTouchPartnerRest } from "../partner-contact/prepareTouchPartnerRest";
import type { prepareHumanKeptReachAdmission } from "./prepareHumanKeptReachAdmission";

/** The same partner at an action second for both planning and admission. */
export interface IHumanReachPartnerClearance {
  at(t: number): ReturnType<ReturnType<ReturnType<typeof prepareTouchPartnerRest>>>;
  admission(side: AutoMovieHumanSide): ReturnType<typeof prepareHumanKeptReachAdmission>;
}
