import type {
  AutoMovieHumanSide,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

import type { ISupportFlight } from "./ISupportFlight";

/**
 * The actual anchoring and flight phases available to the stroke's feet.
 */
export interface ISupport {
  /**
   * Body used to fit both leg goals.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * Both feet's world placements at entry.
   */
  stance: Readonly<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>
  >;

  /**
   * World placements at plant or jump landing.
   */
  landings: Readonly<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>
  >;

  /**
   * The traveling foot, when the profile calls for a step.
   */
  stepFoot: AutoMovieHumanSide | undefined;

  /**
   * Full local action clock in seconds.
   */
  clock: IAutoMovieMotionClock;

  /**
   * Swing clearance in metres.
   */
  clearance: number;

  /**
   * Optional jump phase and shared ballistic displacement.
   */
  flight: ISupportFlight;
}
