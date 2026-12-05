import type { IHumanMountOffSupportsRate } from "./IHumanMountOffSupportsRate";
import type { IHumanMountOffFootTarget } from "./IHumanMountOffFootTarget";

/**
 * The goal while the foot bears, and its world placement on departing.
 */
export interface IHumanMountOffFootMotion extends IHumanMountOffSupportsRate {
  /**
   * The last supported foot goal.
   */
  readonly end: IHumanMountOffFootTarget;

  /**
   * The goal at an action second.
   */
  at(t: number): IHumanMountOffFootTarget;
}
