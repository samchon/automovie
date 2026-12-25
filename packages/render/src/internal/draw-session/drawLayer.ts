import type {
  IAutoMovieFilmLayer,
  IAutoMovieFilmStack,
  IAutoMovieProductionReader,
} from "@automovie/interface";

import type { AutoMovieRenderDraw } from "../../draw/AutoMovieRenderDraw";

/** Match the retained occurrence, including repeated shots and intervening gaps. */
export function drawLayer(
  production: IAutoMovieProductionReader,
  layer: IAutoMovieFilmLayer<IAutoMovieProductionReader.IClock>,
  live: string | null,
  weight: number,
  window?: IAutoMovieFilmStack.IWindow,
): AutoMovieRenderDraw.ILayer {
  const entry = production.entryIndex(layer.entryId);
  if (entry === undefined)
    throw new Error("Unknown production entry " + layer.entryId);
  return {
    entry,
    shot: layer.view.shotId,
    time: layer.view.shotSecond,
    weight,
    live: layer.entryId === live,
    ...(window && { window }),
  };
}
