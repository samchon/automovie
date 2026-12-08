import { type IWalkReachPelvis } from "../../locomotion/IWalkReachPelvis";

/**
 * The already evaluated pelvis at the current action second.
 */
export interface IReachAt {
  /**
   * The action second it was evaluated at.
   */
  time: number;

  /**
   * The pelvis there.
   */
  pelvis: IWalkReachPelvis;
}
