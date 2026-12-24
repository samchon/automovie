import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieSkinTrack,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";
import type { Object3D } from "three";

/**
 * Draws the samples of a prepared motion.
 *
 * The contacts, the correctives and the strain of its skins take the longest to solve. Ask the
 * compiler for them with `staging.skins`, a short interval at a time in the order of playing, and
 * give each answer to `take`.
 */
export interface IAutoMovieRenderBodyPlayer {
  /** The drawn model. */
  readonly object: Object3D;

  /**
   * Draw the sample of a second of the motion. Inside an interval that was taken the skins come
   * from its tracks. At any other second they are solved for the sample.
   *
   * @param side The side that is read where a value jumps. Absent, the right one.
   */
  write(
    sample: IAutoMovieStagedSampleBody,
    second: number,
    side?: AutoMovieCompilerSide,
  ): void;

  /**
   * Take the solved skins of the body over an interval of the motion. They replace those of every
   * interval that this one overlaps.
   *
   * @param tracks All tracks of the interval. A skin without one is at rest in it.
   */
  take(
    tracks: readonly IAutoMovieSkinTrack[],
    interval: IAutoMovieMotionInterval,
  ): void;
}
