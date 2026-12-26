import type { IAutoMovieFilmOptics } from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderDrawFilm } from "../../draw/AutoMovieRenderDrawFilm";
import { readPassTraits } from "../render-passes/readPassTraits";
import type { IDrawFilm } from "./IDrawFilm";
import { drawFilmPicture } from "./drawFilmPicture";
import { holdDrawFilmLayer } from "./holdDrawFilmLayer";
import { sampleDrawFilmLayer } from "./sampleDrawFilmLayer";

/**
 * Place, draw and hold every layer of positive weight but the shown one, then
 * accumulate the shown layer's samples for a film picture in a pass that
 * averages them, of a subject with optics, before the host places the shown
 * layer.
 *
 * Returns the draw operation for the placed layer and its held samples.
 */
export async function prepareDrawFilm<
  TRenderer extends AutoMovieRenderDrawFilm.IRenderer = THREE.WebGLRenderer,
>(film: IDrawFilm<TRenderer>): Promise<(camera: THREE.Camera) => void> {
  const { props }: IDrawFilm<TRenderer> = film;
  if (film.filler)
    return (camera: THREE.Camera): void => drawFilmPicture(film, camera, undefined);
  for (const drawing of film.composition?.beforeShown ?? [])
    await holdDrawFilmLayer(props, drawing, film.place);
  let sampled: IAutoMovieFilmOptics | undefined;
  if (
    (film.composition === null || film.composition.shown !== null) &&
    props.film &&
    readPassTraits(props.pass).samples &&
    props.scene.optics !== undefined
  ) {
    props.restore();
    props.configureRaster();
    sampled = await sampleDrawFilmLayer(props, film.placed, film.place);
  }
  return (camera: THREE.Camera): void =>
    drawFilmPicture(film, camera, sampled);
}
