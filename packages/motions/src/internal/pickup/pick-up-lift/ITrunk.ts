import type { IAutoMovieMotionHumanBendLower } from "@automovie/interface";

import { prepareBendLowerStance } from "../../bend-lowering/prepareBendLowerStance";

/** The solved incline and its restored footing when the stance was closed. */
export interface ITrunk extends IAutoMovieMotionHumanBendLower.ISolved {
  complete?: ReturnType<typeof prepareBendLowerStance>;
}
