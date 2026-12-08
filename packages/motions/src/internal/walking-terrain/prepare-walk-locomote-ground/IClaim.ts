import type { IReaching } from "./IReaching";

/**
 * A swing as it is prepared: its claim on the pelvis over the swing.
 */
export interface IClaim {
  /**
   * A running swing's claim at a ratio of it, metres; none for a walk's.
   */
  flight: ((u: number) => number) | undefined;

  /**
   * A walking swing's scheduled descent at a ratio of it and the lowering its
   * leg asks there, metres; none for a run's, and where the support height is
   * bounded.
   */
  descent: ((u: number, actual: number, from: number) => number) | undefined;

  /**
   * The lowering its leg asks.
   */
  reaching: IReaching;
}
