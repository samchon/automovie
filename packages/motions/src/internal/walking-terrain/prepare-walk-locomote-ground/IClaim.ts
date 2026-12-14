import type { IReachAt } from "./IReachAt";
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
   * A running swing's pre-strike descent claim from body leg reach, metres;
   * keeps the pelvis low enough for the settling foot to stay stationary
   * through landing without extra caller claim reads.
   */
  landing?: (u: number, current: IReachAt) => number;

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
