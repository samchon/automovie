import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";
import { HumanSupportContacts } from "./HumanSupportContacts";
import { getUpPosesHalfKneeling } from "../../compose/floor/getUpPoses";

export namespace HumanSupportScrambleData {
  export const { FEET, on } = HumanSupportContacts;

  /*
   * Lead with the left foot while the right knee carries the body onto the ledge.
   */
  export const HALF_KNEEL: IAutoMovieMotionHumanSupport.IStance["prefer"] =
    getUpPosesHalfKneeling("left");
}
