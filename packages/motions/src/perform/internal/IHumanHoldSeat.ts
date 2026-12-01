import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import type { IHumanMountVisit } from "./IHumanMountVisit";

/*
 * The input of `solveHumanHoldSeat`: one span of a prop's grips and the read
 * it is solved for.
 */
export interface IHumanHoldSeat {
  /*
   * The performance's state.
   */
  state: IAutoMovieMotionHumanPerformanceState;

  /*
   * The prop.
   */
  prop: string;

  /*
   * The prop's spans in film order.
   */
  grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[];

  /*
   * The span solved.
   */
  grip: IAutoMovieMotionHumanPerformanceState.IGrip;

  /*
   * The film second of the read the span is solved for, the visit a mounted
   * carrier's socket chain records.
   */
  seconds: number;

  /*
   * The socket chain's visits read so far.
   */
  path: readonly IHumanMountVisit[];
}
