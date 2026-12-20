import type { IAutoMovieFilmLayer, IAutoMoviePlaybackLayer, IAutoMovieProductionReader, IAutoMovieSequenceDisplay } from "@automovie/interface";

/** Match the retained occurrence, including repeated shots and intervening gaps. */
export function drawLayer(
  production: IAutoMovieProductionReader,
  layer: IAutoMovieFilmLayer,
  live: string | null,
  weight: number,
): IAutoMoviePlaybackLayer {
  const entry: number = production.layout.entries.findIndex(
    (item: IAutoMovieSequenceDisplay.IEntry): boolean => item.entryId === layer.entryId,
  );
  if (entry < 0) throw new Error("Unknown production entry " + layer.entryId);
  return {
    entry, shot: layer.view.shotId, time: layer.view.shotSecond,
    weight, live: layer.entryId === live,
  };
}
