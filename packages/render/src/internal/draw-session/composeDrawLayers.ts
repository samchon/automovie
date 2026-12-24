import type { IAutoMovieFilmColorLayer } from "@automovie/interface";

import type { AutoMovieRenderDraw } from "../../draw/AutoMovieRenderDraw";

/**
 * Select which planned transition layers a picture draws and holds: layers of
 * positive weight, in plan order, the live one in slot 1 and the others in
 * slots 0, 2, 3 and on, with every drawn layer but the shown one placed first. Film
 * drawing and the Viewer inspector share this policy; each keeps its own
 * graphics, optics and disposal. A colour that shows through the layers stays
 * beside them, since nothing places it. Returns null outside a transition.
 */
export function composeDrawLayers(
  layers: readonly AutoMovieRenderDraw.ILayer[] | null,
  shown: AutoMovieRenderDraw.ILayer | null,
  backdrop?: IAutoMovieFilmColorLayer,
): AutoMovieRenderDraw.ILayerComposition | null {
  if (layers === null) return null;
  const visible: AutoMovieRenderDraw.ICompositeLayer[] = [];
  const beforeShown: AutoMovieRenderDraw.ICompositeLayer[] = [];
  let shownDrawing: AutoMovieRenderDraw.ICompositeLayer | null = null;
  let held: number = 0;
  for (const layer of layers) {
    if (layer.weight <= 0) continue;
    const drawing: AutoMovieRenderDraw.ICompositeLayer = {
      layer,
      slot: layer.live ? 1 : held === 0 ? 0 : held + 1,
      weight: layer.weight,
      ...(layer.window && { window: layer.window }),
    };
    if (!layer.live) ++held;
    visible.push(drawing);
    if (layer === shown) shownDrawing = drawing;
    else beforeShown.push(drawing);
  }
  return {
    layers: visible,
    beforeShown,
    shown: shownDrawing,
    ...(backdrop && { backdrop }),
  };
}
