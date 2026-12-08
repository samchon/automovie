import type { IAutoMoviePlaybackLayer } from "@automovie/interface";

import type { AutoMovieRenderDraw } from "../../draw/AutoMovieRenderDraw";

/**
 * Select which planned transition layers a picture draws and holds: layers of
 * positive weight, in plan order, the live one in slot 1 and an outgoing one
 * in slot 0, with every drawn layer but the shown one placed first. Film
 * drawing and the Viewer inspector share this policy; each keeps its own
 * graphics, optics and disposal. Returns null outside a transition.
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
