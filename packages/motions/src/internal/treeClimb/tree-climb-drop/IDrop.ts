import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFoot } from "./IFoot";
import type { IJointBlend } from "./IJointBlend";

/**
 * The drop's displayed hang, floor landing, and stand.
 */
export interface IDrop {
  /**
   * Resolved hanging angles with the old support goals released.
   */
  hang: IAutoMovieMotionHumanPosture;
  /**
   * The vertical gap to the lower toe in metres.
   */
  height: number;
  /**
   * The toe-bone height used to publish the action's existing fall clock.
   */
  scheduled: number;
  /**
   * The hanging shape where the foot meets the floor.
   */
  landed: IAutoMovieMotionHumanPosture;
  /**
   * The stance at the end of absorption.
   */
  stood: IAutoMovieMotionHumanPosture;
  /**
   * The root from the landing to the stance, by the ratio of the absorption.
   */
  root: (ratio: number) => IAutoMovieVector3;
  /**
   * All displayed joints read by the absorption blend, with their angles at
   * either end.
   */
  blends: readonly IJointBlend[];
  /**
   * Contact sockets and landing acquisitions by foot.
   */
  feet: Record<AutoMovieHumanSide, IFoot>;
}
