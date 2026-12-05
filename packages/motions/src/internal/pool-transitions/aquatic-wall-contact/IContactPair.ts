import type { IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";

import type { ISurface as IHumanSupportStepPlantsSurface } from "../../carrier-support/human-support-step-plants/ISurface";

/**
 * Prepared anchors and exact posing from the current material frame.
 */
export interface IContactPair {
  /**
   * Initial keyed body positioned around the pair's midpoint.
   */
  start: IAutoMovieMotionHumanPosture;
  /**
   * Put another phase key at the same authored wall depth before planting.
   */
  center(
    posture: IAutoMovieMotionHumanPosture,
    wall: IHumanSupportStepPlantsSurface,
  ): IAutoMovieMotionHumanPosture;
  /**
   * Hand or foot material anchors, left then right.
   */
  anchor: readonly IAutoMovieVector3[];
  /**
   * Both effectors on the wall at the current phase pose.
   */
  make(
    posture: IAutoMovieMotionHumanPosture,
    wall: IHumanSupportStepPlantsSurface,
  ): IAutoMovieMotionHumanPosture;
  /**
   * Check each displayed socket and the extent of its footprint.
   */
  verify(
    posture: IAutoMovieMotionHumanPosture,
    wall: IHumanSupportStepPlantsSurface,
  ): number[];
}
