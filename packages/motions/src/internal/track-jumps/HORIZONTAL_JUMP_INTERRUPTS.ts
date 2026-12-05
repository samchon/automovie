import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

import { JUMP_INTERRUPTS } from "../jump/JUMP_INTERRUPTS";

/** The outgoing cuts once the horizontal jump lands. */
export const HORIZONTAL_JUMP_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] =
  JUMP_INTERRUPTS;
