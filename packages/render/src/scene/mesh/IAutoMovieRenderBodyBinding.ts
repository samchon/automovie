import type { IAutoMovieStagedSampleBody } from "@automovie/interface";

import type { Object3D } from "three";

import type { IAutoMovieRenderBodyMotion } from "./IAutoMovieRenderBodyMotion";
import type { IAutoMovieRenderBodyPlayer } from "./IAutoMovieRenderBodyPlayer";
import type { IAutoMovieRenderSkinWorkers } from "./IAutoMovieRenderSkinWorkers";

/** What writes the samples of one body onto its drawn model. */
export interface IAutoMovieRenderBodyBinding {
  /** The drawn model. */
  readonly object: Object3D;

  /** Links that nothing of the model rides, by id. They move and nothing shows it. */
  readonly bare: readonly string[];

  /**
   * Channels that no output of the model is known to carry, by id. One that only a
   * sink without a list of its names gets is among them.
   */
  readonly silent: readonly string[];

  /**
   * Loose parts whose points are not drawn, by id. The model shows them at rest, or not
   * at all.
   *
   * @todo A model does not name the part that shows a loose part. Once it does, their
   *   points and the pieces of a cut are drawn, and this lists only those without one.
   */
  readonly loose: readonly string[];

  /**
   * Draw one sample. A body that does not exist is hidden and nothing else is
   * written. The contacts and correctives of its skin are solved for it, so prepare
   * a motion that is played.
   */
  write(sample: IAutoMovieStagedSampleBody): void;

  /**
   * Solve the contacts and correctives of the skin for a motion before it plays. What
   * is drawn does not change by it.
   *
   * @param workers Threads that solve several seconds at once. The keys are the same
   *   with any number of them. Without them the whole motion is solved before this
   *   returns.
   */
  prepare(motion: IAutoMovieRenderBodyMotion, workers?: IAutoMovieRenderSkinWorkers): IAutoMovieRenderBodyPlayer;
}
