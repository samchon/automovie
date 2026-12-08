import type { IAutoMovieVector3 } from "@automovie/interface";

import { type IWalkReachStance } from "../../locomotion/IWalkReachStance";

/**
 * One leg as the lowering reads it.
 */
export interface ISide {
  /**
   * The hip joint under the unlowered root, world metres.
   */
  joint: IAutoMovieVector3;

  /**
   * Its foot's claim on the pelvis.
   */
  weight: number;

  /**
   * The lowering it claims in place of its stance's, metres.
   */
  named: number | undefined;

  /**
   * Whether its stance takes part in the root solve: a named swing claim, or a
   * foot with no stance weight, does not read its stance there.
   */
  bearing: boolean;

  /**
   * Its stance under a hip.
   */
  stance: (hip: IAutoMovieVector3, solved?: number) => IWalkReachStance;

  /**
   * Its pitch solved in preparation, degrees.
   */
  pitch: number | undefined;
}
