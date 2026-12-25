import type { IAutoMovieRenderEffectViewerObject } from "../../scene/viewer/IAutoMovieRenderEffectViewerObject";
import type { IMountedFluidFeature } from "./IMountedFluidFeature";

/** The drawn effects and fluid features of one shot. */
export interface IMountedShotEffects {
  /** One billboard emitter per compiled effect, in declaration order. */
  readonly effects: readonly IAutoMovieRenderEffectViewerObject[];

  /** The surface and the drops of each fluid feature, in declaration order. */
  readonly fluid: readonly IMountedFluidFeature[];
}
