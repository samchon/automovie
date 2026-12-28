import type {
  IAutoMovieFilmOptics,
  IAutoMoviePlaybackLayer,
} from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderDraw } from "../../draw/AutoMovieRenderDraw";
import type { AutoMovieRenderDrawFilm } from "../../draw/AutoMovieRenderDrawFilm";
import { placeDrawFilmLayer } from "./placeDrawFilmLayer";

/**
 * Place a layer at the drawn second through the picture's beauty `sample`,
 * which accumulates its samples when its optics there have them.
 */
export function sampleDrawFilmLayer<
  TRenderer extends AutoMovieRenderDrawFilm.IRenderer = THREE.WebGLRenderer,
>(
  props: AutoMovieRenderDrawFilm.IProps<TRenderer>,
  layer: Pick<IAutoMoviePlaybackLayer, "entry" | "shot"> | null,
  place?: AutoMovieRenderDraw.IPreparedPicture["place"],
): Promise<IAutoMovieFilmOptics | undefined> {
  return props.beauty.sample({
    scene: props.scene,
    seconds: props.seconds,
    width: props.width,
    height: props.height,
    seek: placeDrawFilmLayer(props, layer, place),
    camera: props.camera,
    ...(props.supersample === undefined
      ? {}
      : { supersample: props.supersample }),
    ...(props.alpha === undefined ? {} : { alpha: props.alpha }),
    ...(props.taken === undefined ? {} : { taken: props.taken }),
  });
}
