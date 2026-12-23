import type { IAutoMovieFilmOptics } from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderDrawFilm } from "../../draw/AutoMovieRenderDrawFilm";

/**
 * Draw the placed layer through `camera`: the graphics plate, or the beauty
 * picture with the optics its samples were accumulated with.
 */
export function renderDrawFilmLayer<
  TRenderer extends AutoMovieRenderDrawFilm.IRenderer = THREE.WebGLRenderer,
>(
  props: AutoMovieRenderDrawFilm.IProps<TRenderer>,
  camera: THREE.Camera,
  sampled: IAutoMovieFilmOptics | undefined,
): void {
  if (props.shade === "graphics")
    props.beauty.plate({
      scene: props.scene,
      camera,
      seconds: props.seconds,
      width: props.width,
      height: props.height,
      ...(props.supersample === undefined
        ? {}
        : { supersample: props.supersample }),
    });
  else
    props.beauty.draw({
      scene: props.scene,
      camera,
      seconds: props.seconds,
      width: props.width,
      height: props.height,
      sampled,
      ...(props.supersample === undefined
        ? {}
        : { supersample: props.supersample }),
      ...(props.alpha === undefined ? {} : { alpha: props.alpha }),
    });
}
