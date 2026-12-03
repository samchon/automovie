import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

import { getUpPoses } from "../../compose/floor/getUpPoses";

export namespace HumanSupportScrambleData {
  /*
   * Lead with the left foot while the right knee carries the body onto the ledge.
   */
  export const HALF_KNEEL: IAutoMovieMotionHumanSupport.IStance["prefer"] =
    getUpPoses.halfKneeling("left");
}
