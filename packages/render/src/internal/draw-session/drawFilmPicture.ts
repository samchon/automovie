import type { IAutoMovieFilmOptics } from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderDraw } from "../../draw/AutoMovieRenderDraw";
import type { AutoMovieRenderDrawFilm } from "../../draw/AutoMovieRenderDrawFilm";
import { readPassTraits } from "../render-passes/readPassTraits";
import type { IDrawFilm } from "./IDrawFilm";
import { clearFiller } from "./clearFiller";
import { readMixedSources } from "./readMixedSources";
import { renderDrawFilmLayer } from "./renderDrawFilmLayer";

/**
 * Draw the placed shown layer through `camera` and, for a transition, hold it
 * and composite the held layers onto the canvas; a transition none of whose
 * layers has weight, a fade's midpoint, is the cleared canvas.
 */
export function drawFilmPicture<
  TRenderer extends AutoMovieRenderDrawFilm.IRenderer = THREE.WebGLRenderer,
>(
  film: IDrawFilm<TRenderer>,
  camera: THREE.Camera,
  sampled: IAutoMovieFilmOptics | undefined,
): void {
  const { props }: IDrawFilm<TRenderer> = film;
  if (film.filler) {
    clearFiller(
      props.renderer,
      film.filler,
      !readPassTraits(props.pass).filler,
    );
    return;
  }
  const composition: AutoMovieRenderDraw.ILayerComposition | null =
    film.composition;
  if (composition === null) {
    renderDrawFilmLayer(props, camera, sampled);
    return;
  }
  if (composition.shown !== null) {
    renderDrawFilmLayer(props, camera, sampled);
    props.beauty.hold(composition.shown.slot);
  }
  const sources: ReturnType<typeof readMixedSources> = readMixedSources(
    composition,
    props.pass,
  );
  if (sources.length === 0) {
    props.renderer.setRenderTarget(null);
    props.renderer.clear();
    return;
  }
  props.beauty.composite(sources, props.transparent);
}
