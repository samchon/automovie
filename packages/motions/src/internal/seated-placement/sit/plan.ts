import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanSit,
} from "@automovie/interface";

import { prepare as humanSeatingPrepare } from "../../locomotion/human-seating/prepare";

/** The prepared support plan a dependent composition places in its frame. */
export function plan(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSit.IParams>,
): IAutoMovieMotionHumanActionPlan {
  return humanSeatingPrepare(context);
}
