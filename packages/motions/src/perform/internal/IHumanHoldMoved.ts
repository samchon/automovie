import type { IHumanHoldSeat } from "./IHumanHoldSeat";

/*
 * The input of `solveHumanHoldMoved`: a span and the film second its offset
 * is read at.
 */
export interface IHumanHoldMoved extends IHumanHoldSeat {
  /*
   * Film seconds within the span.
   */
  at: number;
}
