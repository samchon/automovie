import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * A free axis and the bounds of the turn about it.
 */
export interface IHumanContactFreedomAxis {
  /*
   * The axis, a unit vector in the hand's frame.
   */
  axis: IAutoMovieVector3;
  /*
   * The least turn, degrees.
   */
  from: number;
  /*
   * The greatest turn, degrees.
   */
  to: number;
  /*
   * The turn a fit tries first, degrees, within the bounds (a slab's
   * bias); the asked rotation's own when absent.
   */
  start?: number;
}
