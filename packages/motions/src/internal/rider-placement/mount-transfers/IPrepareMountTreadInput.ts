import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IPrepareMountSeatSolid } from "./IPrepareMountSeatSolid";
import type { IPrepareMountTreadPlate } from "./IPrepareMountTreadPlate";

/**
 * The footprint and hardware observed once during preparation.
 */
export interface IPrepareMountTreadInput {
  /**
   * The rider's canonical profile.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The side that will bear.
   */
  side: AutoMovieHumanSide;

  /**
   * The displayed key supplying the foot and toes' relative geometry.
   */
  pose: IAutoMoviePose;

  /**
   * The physical plate in the named tread's local axes.
   */
  plate: IPrepareMountTreadPlate;

  /**
   * All other iron pieces in those same axes, excluding the tread.
   */
  iron: readonly IPrepareMountSeatSolid[];

  /**
   * The exact desired ankle rotation in the named tread's axes.
   */
  rotation: IAutoMovieQuaternion;

  /**
   * The ball's authored fore/aft coordinate in the named tread, metres.
   */
  depth: number;

  /**
   * Test this exact lateral abscissa in the legal interval when given.
   */
  x?: number;

  /**
   * Actual local height of the verified ball, zero when omitted.
   */
  y?: number;
}
