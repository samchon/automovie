import type { IAutoMovieFilmOptics } from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderDrawFilm } from "../../draw/AutoMovieRenderDrawFilm";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { renderWithoutBackdrop } from "../film-compositing/renderWithoutBackdrop";
import { readPassTraits } from "../render-passes/readPassTraits";

/**
 * Draw the placed layer through `camera`, under the pass already applied to it.
 *
 * A pass without the film's response is drawn by the host. One with it is drawn
 * through the beauty stages with the optics its samples were accumulated with,
 * or as one plain sample when the pass averages none.
 */
export function renderDrawFilmLayer<
  TRenderer extends AutoMovieRenderDrawFilm.IRenderer = THREE.WebGLRenderer,
>(
  props: AutoMovieRenderDrawFilm.IProps<TRenderer>,
  camera: THREE.Camera,
  sampled: IAutoMovieFilmOptics | undefined,
): void {
  const traits: IAutoMovieRenderPass.ISettledTraits = readPassTraits(
    props.pass,
  );
  if (!traits.response) {
    props.surface(camera);
    return;
  }
  if (!traits.samples) {
    renderWithoutBackdrop(props.scene.scene, props.alpha, (): void =>
      props.beauty.plate({
        scene: props.scene,
        camera,
        seconds: props.seconds,
        width: props.width,
        height: props.height,
        ...(props.supersample === undefined
          ? {}
          : { supersample: props.supersample }),
      }),
    );
    return;
  }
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
    ...(props.uncut === undefined ? {} : { uncut: props.uncut }),
    ...(props.deep === undefined ? {} : { deep: props.deep }),
  });
}
