import type {
  IAutoMovieFilmLayer,
  IAutoMovieProductionReader,
} from "@automovie/interface";

import { pictureLayers } from "./pictureLayers";
import { readProductionPicture } from "./readProductionPicture";

/** Read the active shot from the same immutable edit as the draw. */
export function liveLayer(
  production: IAutoMovieProductionReader,
  seconds: number,
): IAutoMovieFilmLayer<IAutoMovieProductionReader.IClock> | null {
  const { picture, live } = readProductionPicture(production, seconds);
  return pictureLayers(picture).find(({ entryId }): boolean => entryId === live) ??
    null;
}
