import type { AutoMovieRenderTransitionDisplays } from "../../scene/AutoMovieRenderTransitionDisplays";
import { compositeTransitionDisplays } from "./compositeTransitionDisplays";
import type { IDrawBeauty } from "./IDrawBeauty";

/** Composite the held layers of a transition onto the canvas. */
export function compositeBeautyLayers(
  beauty: IDrawBeauty,
  layers: readonly AutoMovieRenderTransitionDisplays.IHeldLayer[],
  transparent: boolean,
): void {
  compositeTransitionDisplays(
    beauty.displays,
    beauty.renderer,
    layers,
    transparent,
  );
}
