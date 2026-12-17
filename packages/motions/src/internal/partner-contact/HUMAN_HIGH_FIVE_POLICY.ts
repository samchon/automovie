import type { IAutoMovieMotionHumanComposition } from "@automovie/interface";

import type { HumanHighFivePhase } from "./HumanHighFivePhase";

/** The meeting's family and decisive contact. Each occurrence binds its own cuts. */
export const HUMAN_HIGH_FIVE_POLICY: IAutoMovieMotionHumanComposition<HumanHighFivePhase>["policy"] = {
  family: "highFive",
  decisive: "meet",
};
