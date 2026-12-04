import type { IAutoMovieMotionHumanWalkFoot } from "@automovie/interface";

import type { staggerRecover } from "./staggerRecover";

export interface IStaggerDorsalSwing extends IAutoMovieMotionHumanWalkFoot.IScheduled {
  swing: NonNullable<IAutoMovieMotionHumanWalkFoot.IScheduled["swing"]>;
  /** The share of the whole step, including its initial foot rise. */
  ratio: number;
  step: staggerRecover.IStep;
  distance?: never;
}
