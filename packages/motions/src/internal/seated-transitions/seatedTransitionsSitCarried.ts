import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanSit, IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { AutoMovieMotionHumanSeatedTransitions } from "../../everyday/AutoMovieMotionHumanSeatedTransitions";

/**
 * Mounts a high or astride seat, including a seat on a moving carrier.
 */
export function seatedTransitionsSitCarried(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSit.IParams>,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanSeatedTransitions.sit(context);
}
