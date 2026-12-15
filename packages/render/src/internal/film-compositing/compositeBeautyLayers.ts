import type { AutoMovieRenderTransitionDisplays } from "../../scene/animation/AutoMovieRenderTransitionDisplays";
import type { IDrawBeauty } from "./IDrawBeauty";
import { compositeTransitionDisplays } from "./compositeTransitionDisplays";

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
