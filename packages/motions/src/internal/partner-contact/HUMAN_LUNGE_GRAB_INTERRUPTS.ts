import { HUMAN_TOUCH_INTERRUPTS } from "../touch-contact/HUMAN_TOUCH_INTERRUPTS";
import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

/**
 * Cancel table: the grab's own.
 */
export const HUMAN_LUNGE_GRAB_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] =
  HUMAN_TOUCH_INTERRUPTS;
