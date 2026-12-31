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
   * Find the link that carries a node, as `IAutoMovieRenderBodyBinding.carrier` does. It is also
   * `null` where the motion leaves dents, waves or lying matter on the body.
   */
  carrier(node: Object3D): string | null;

  /**
   * Draw the sample of a second of the motion. Inside an interval that was taken the skins come
   * from its tracks. At any other second they are solved for the sample.
   *
   * @param side The side that is read where a value jumps. Defaults to right. The terminal
   *   skin always uses the incoming side.
   */
  write(
    sample: IAutoMovieStagedSampleBody,
    second: number,
    side?: AutoMovieCompilerSide,
  ): void;

  /**
   * Take the solved skins of the body over an interval of the motion. An interval of positive
   * length replaces overlapping intervals. A point replaces only that side of that second.
   * Points take precedence without changing the blend at neighboring seconds.
   *
   * @param tracks All tracks of the interval. A skin without one is at rest in it.
   * @param side For a point, the solved side. Defaults to right except at the terminal end.
   */
  take(
    tracks: readonly IAutoMovieSkinTrack[],
    interval: IAutoMovieMotionInterval,
    side?: AutoMovieCompilerSide,
  ): void;
}
