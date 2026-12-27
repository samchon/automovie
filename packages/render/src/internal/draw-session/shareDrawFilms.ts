import type * as THREE from "three";

import type { AutoMovieRenderDrawFilm } from "../../draw/AutoMovieRenderDrawFilm";
import type { IDrawFilm } from "./IDrawFilm";
import { drawFilmPicture } from "./drawFilmPicture";
import { paintDrawFilmLayer } from "./paintDrawFilmLayer";
import { placeDrawFilmLayer } from "./placeDrawFilmLayer";

/**
 * Place every layer before the shown one once for all pictures of one prepared
 * second, and draw and hold it in each picture that composites, every layer as
 * one sample.
 *
 * Returns, in the order of the pictures, the operation that draws a picture once
 * the shown layer is placed, or the error of a picture that could not draw a
 * layer, which leaves the others as they are. A failed placement rejects.
 */
export async function shareDrawFilms<
  TRenderer extends AutoMovieRenderDrawFilm.IRenderer = THREE.WebGLRenderer,
>(
  films: readonly IDrawFilm<TRenderer>[],
): Promise<AutoMovieRenderDrawFilm.Shared[]> {
  const failed: Map<IDrawFilm<TRenderer>, unknown> = new Map();
  const mixed: readonly IDrawFilm<TRenderer>[] = films.filter(
    ({ composition }): boolean => composition !== null,
  );
  // The pictures share one plan, so each composition holds the same layers.
  for (const drawing of mixed[0]?.composition?.beforeShown ?? []) {
    const { props, place }: IDrawFilm<TRenderer> = mixed[0]!;
    props.restore();
    props.configureRaster();
    await placeDrawFilmLayer(props, drawing.layer, place)(props.seconds);
    for (const film of mixed) {
      if (failed.has(film)) continue;
      try {
        paintDrawFilmLayer(film.props, drawing, undefined);
      } catch (error: unknown) {
        failed.set(film, error);
      }
    }
  }
  return films.map((film): AutoMovieRenderDrawFilm.Shared =>
    failed.has(film)
      ? { success: false, error: failed.get(film) }
      : {
          success: true,
          draw: (camera: THREE.Camera): void =>
            drawFilmPicture(film, camera, undefined),
        });
}
