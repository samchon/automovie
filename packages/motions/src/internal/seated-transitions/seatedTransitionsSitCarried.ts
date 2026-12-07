import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSit,
} from "@automovie/interface";

import { seatedTransitionsSit } from "./seatedTransitionsSit";

/**
 * Mounts a high or astride seat, including a seat on a moving carrier.
 */
export function seatedTransitionsSitCarried(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSit.IParams>,
): IAutoMovieMotionHumanPrepared {
  return seatedTransitionsSit(context);
}
