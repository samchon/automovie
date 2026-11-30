import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

import { getUpPoses } from "../../compose/floor/getUpPoses";
import { HumanSupportContacts } from "./HumanSupportContacts";

export namespace HumanSupportScrambleData {
  export const { FEET, on } = HumanSupportContacts;

  /*
   * Lead with the left foot while the right knee carries the body onto the ledge.
   */
  export const HALF_KNEEL: IAutoMovieMotionHumanSupport.IStance["prefer"] =
    getUpPoses.halfKneeling("left");
}
