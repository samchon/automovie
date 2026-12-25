import type * as THREE from "three";

import type { AutoMovieRenderDraw } from "../../draw/AutoMovieRenderDraw";
import type { AutoMovieRenderDrawFilm } from "../../draw/AutoMovieRenderDrawFilm";
import type { IDrawFilm } from "./IDrawFilm";
import type { IPlanDrawPictureResult } from "./IPlanDrawPictureResult";
import { composeDrawLayers } from "./composeDrawLayers";
import { planDrawPicture } from "./planDrawPicture";

/**
 * Plan one draw call's picture at its drawn second by {@link planDrawPicture}:
 * the shown layer is the shot the picture shows most of, or outside every
 * transition the entry live at the second, and only a film picture keeps the
 * transition's layers to composite. A refused plan throws.
 */
export function createDrawFilm<
  TRenderer extends AutoMovieRenderDrawFilm.IRenderer = THREE.WebGLRenderer,
>(props: AutoMovieRenderDrawFilm.IProps<TRenderer>): IDrawFilm<TRenderer> {
  const plan: IPlanDrawPictureResult = planDrawPicture(
    props.name,
    props.scene,
    props.seconds,
  );
  const layers: AutoMovieRenderDraw.ILayer[] | null = props.film
    ? plan.layers
    : null;
  return {
    props,
    layers,
    filler: plan.filler,
    composition: composeDrawLayers(layers, plan.shown, plan.backdrop),
    placed: plan.placed,
    byShot: plan.shown !== null && !plan.shown.live,
  };
}
