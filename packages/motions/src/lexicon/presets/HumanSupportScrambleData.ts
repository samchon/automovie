import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

import {
  getUpHalfKneelingPose,
} from "../../internal/floor-support/recovery/getUpHalfKneelingPose";

export namespace HumanSupportScrambleData {
  /*
   * Lead with the left foot while the right knee carries the body onto the ledge.
   */
  export const HALF_KNEEL: IAutoMovieMotionHumanSupport.IStance["prefer"] =
    getUpHalfKneelingPose("left");
}
