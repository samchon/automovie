import type { IAutoMovieStagedSampleBody } from "@automovie/interface";
import type { Object3D } from "three";

import type { IAutoMovieRenderBodyMotion } from "./IAutoMovieRenderBodyMotion";
import type { IAutoMovieRenderBodyPlayer } from "./IAutoMovieRenderBodyPlayer";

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
   * Draw one sample. A body that does not exist is hidden and nothing else is
   * written. The contacts, the correctives and the strain of its skins are solved for it, so
   * prepare a motion that is played.
   */
  write(sample: IAutoMovieStagedSampleBody): void;

  /**
   * Prepare what a motion leaves on the body, such as dents, waves and the matter that lies on
   * it. What is drawn does not change by it.
   */
  prepare(motion: IAutoMovieRenderBodyMotion): IAutoMovieRenderBodyPlayer;
}
