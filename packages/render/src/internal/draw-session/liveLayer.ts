import type { IAutoMovieFilmLayer, IAutoMovieProductionReader } from "@automovie/interface";

import { readProductionPicture } from "./readProductionPicture";

/** Read the active shot from the same immutable edit as the draw. */
export function liveLayer(
  production: IAutoMovieProductionReader,
  seconds: number,
): IAutoMovieFilmLayer<IAutoMovieProductionReader.IClock> | null {
  const { picture, live } = readProductionPicture(production, seconds);
  if (picture.type === "gap") return null;
  if (picture.type === "play") return picture;
  return picture.incoming.entryId === live ? picture.incoming : picture.outgoing;
}
