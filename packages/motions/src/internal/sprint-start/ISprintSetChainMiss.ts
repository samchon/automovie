import type { ISprintSetChain } from "./ISprintSetChain";

/**
 * A set chain at one elevation of the shank, with how far its shoulders lie
 * beyond the arms' reach of the wrists.
 */
export interface ISprintSetChainMiss extends ISprintSetChain {
  /** The shoulders' distance from the wrists less the arms' reach, metres. */
  miss: number;
}
