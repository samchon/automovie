import type { IAutoMovieRenderSoftPropFrame } from "@automovie/interface";

import type { IAutoMovieRenderSoftPropView } from "../geometry/IAutoMovieRenderSoftPropView";

/** The soft meshes one scene projection owns for its current film instant. */
export interface IAutoMovieRenderSceneSoftProps {
  /**
   * Replace the projected set from the given film instant. Existing subjects
   * keep their mesh identity, and omitted subjects are removed.
   *
   * @param view From where they are drawn. A cord then takes as many sides and
   *   chords as keep it round to half a pixel; without it, as many as a cord of
   *   200 pixels in width needs.
   */
  update(
    frames: readonly IAutoMovieRenderSoftPropFrame[],
    view?: IAutoMovieRenderSoftPropView,
  ): void;

  /** Remove and release the meshes held by the projection, then close updates. */
  dispose(): void;
}
