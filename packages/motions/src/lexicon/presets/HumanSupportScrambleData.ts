import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

import { getUp } from "../../floor/internal/getUp";
import { HumanSupportContacts } from "./HumanSupportContacts";

export namespace HumanSupportScrambleData {
  export const { FEET, on } = HumanSupportContacts;

  /*
   * Lead with the left foot while the right knee carries the body onto the ledge.
   */
  export const HALF_KNEEL: IAutoMovieMotionHumanSupport.IStance["prefer"] =
    getUp.halfKneeling("left");
}
