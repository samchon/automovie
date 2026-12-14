import type { IAutoMovieResolvedBones } from "@automovie/interface";

import type { prepareTouchPartnerRest } from "../partner-contact/prepareTouchPartnerRest";

/** The same partner at an action second for both planning and admission. */
export interface IHumanReachPartnerClearance {
  at(t: number): ReturnType<ReturnType<ReturnType<typeof prepareTouchPartnerRest>>>;
  bones(t: number): IAutoMovieResolvedBones;
}
