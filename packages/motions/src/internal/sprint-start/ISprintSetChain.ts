import type { ISprintSetChainPoint } from "./ISprintSetChainPoint";

/** The distinct points of the solved sagittal set. */
export interface ISprintSetChain {
  /**
   * The hip joints' midpoint.
   */
  hip: ISprintSetChainPoint;

  /**
   * The shoulders' midpoint.
   */
  shoulders: ISprintSetChainPoint;
}
