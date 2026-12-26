import type { IAutoMoviePlaybackLayer } from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderDraw } from "../../draw/AutoMovieRenderDraw";
import type { AutoMovieRenderDrawFilm } from "../../draw/AutoMovieRenderDrawFilm";
import { placeDrawLayer } from "./placeDrawLayer";
import { preparePlacedScene } from "./preparePlacedScene";

/**
 * A layer's placement at an output second on its own entry clock by
 * {@link placeDrawLayer}, followed by the subject's render-target work at that
 * second.
 */
export function placeDrawFilmLayer<
  TRenderer extends AutoMovieRenderDrawFilm.IRenderer = THREE.WebGLRenderer,
>(
  props: AutoMovieRenderDrawFilm.IProps<TRenderer>,
  layer: Pick<IAutoMoviePlaybackLayer, "entry" | "shot"> | null,
  place?: AutoMovieRenderDraw.IPreparedPicture["place"],
): (seconds: number) => Promise<void> {
  return async (at: number): Promise<void> => {
    if (place) await place(layer, at);
    else await placeDrawLayer(props.name, props.scene, layer, at);
    preparePlacedScene(props.scene, props.renderer, at);
  };
}
