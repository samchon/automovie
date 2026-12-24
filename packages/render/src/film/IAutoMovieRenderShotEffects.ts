import type {
  IAutoMovieCompiledEffect,
  IAutoMovieFluidDomain,
  IAutoMovieFluidFeature,
} from "@automovie/interface";

import type { IAutoMovieRenderMaterialLibrary } from "../scene/material/IAutoMovieRenderMaterialLibrary";

/** One shot's compiled effects and fluid features. */
export interface IAutoMovieRenderShotEffects {
  /** Effect streams on the shot clock from the effects of the shot's motion. */
  readonly effects?: readonly IAutoMovieCompiledEffect[];

  /** The admitted fluid domains that `fluidFeatures` bind. */
  readonly fluidDomains?: readonly IAutoMovieFluidDomain[];

  /**
   * Admitted fluid features, each drawn as its domain's free surface and
   * drops at the shot second.
   */
  readonly fluidFeatures?: readonly IAutoMovieFluidFeature[];

  /**
   * The shot's material library, which resolves every material that a fluid
   * feature or an effect names. A feature that names none is drawn in the
   * neutral default, with the fault `material-missing`.
   */
  readonly materials?: Pick<IAutoMovieRenderMaterialLibrary, "resolve">;
}
