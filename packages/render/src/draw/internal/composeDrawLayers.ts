import type { IAutoMoviePlaybackLayer } from "@automovie/interface";

import type { AutoMovieRenderDraw } from "../AutoMovieRenderDraw";

/*
 * Select a transition picture's drawn layers in plan order: only layers of
 * positive weight are drawn, the live layer holds slot 1 and an outgoing one
 * slot 0, and every drawn layer but the shown one is placed before it. A fade's
 * midpoint draws no layer, so its consumers clear the canvas.
 */
export function composeDrawLayers(
  layers: readonly IAutoMoviePlaybackLayer[] | null,
  shown: IAutoMoviePlaybackLayer | null,
): AutoMovieRenderDraw.ILayerComposition | null {
  if (layers === null) return null;
  const visible: AutoMovieRenderDraw.ICompositeLayer[] = [];
  const beforeShown: AutoMovieRenderDraw.ICompositeLayer[] = [];
  let shownDrawing: AutoMovieRenderDraw.ICompositeLayer | null = null;
  for (const layer of layers) {
    if (layer.weight <= 0) continue;
    const drawing: AutoMovieRenderDraw.ICompositeLayer = {
      layer,
      slot: layer.live ? 1 : 0,
      weight: layer.weight,
    };
    visible.push(drawing);
    if (layer === shown) shownDrawing = drawing;
    else beforeShown.push(drawing);
  }
  return { layers: visible, beforeShown, shown: shownDrawing };
}
