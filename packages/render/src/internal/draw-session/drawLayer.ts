import type {
  IAutoMovieFilmLayer,
  IAutoMoviePlaybackLayer,
  IAutoMovieProductionReader,
} from "@automovie/interface";

/** Match the retained occurrence, including repeated shots and intervening gaps. */
export function drawLayer(
  production: IAutoMovieProductionReader,
  layer: IAutoMovieFilmLayer<IAutoMovieProductionReader.IClock>,
  live: string | null,
  weight: number,
): IAutoMoviePlaybackLayer {
  const entry = production.entryIndex(layer.entryId);
  if (entry === undefined)
    throw new Error("Unknown production entry " + layer.entryId);
  return {
    entry,
    shot: layer.view.shotId,
    time: layer.view.shotSecond,
    weight,
    live: layer.entryId === live,
  };
}
