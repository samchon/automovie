import type { IAutoMovieMotionHumanPhasesScaled } from "@automovie/interface";

import { DOUBLE_SUPPORT } from "./DOUBLE_SUPPORT";

/** Both feet settle over the final 18% of the same crossing (provisional). */
export const SETTLE: IAutoMovieMotionHumanPhasesScaled = {
  ...DOUBLE_SUPPORT,
  duration: 0.432,
};
