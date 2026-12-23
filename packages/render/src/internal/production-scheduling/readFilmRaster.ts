import type { IAutoMovieRenderFilm } from "../../film/IAutoMovieRenderFilm";

/** The delivery raster of a film, with the documented size where it states none. */
export function readFilmRaster({
  width = 1280,
  height = 720,
}: Pick<IAutoMovieRenderFilm, "width" | "height">): {
  width: number;
  height: number;
} {
  return { width, height };
}
