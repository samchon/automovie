import type { IAutoMovieFilmOptics } from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderDraw } from "../../draw/AutoMovieRenderDraw";
import type { AutoMovieRenderDrawFilm } from "../../draw/AutoMovieRenderDrawFilm";
import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import { applyRenderMode } from "../render-modes/applyRenderMode";
import { placeDrawFilmLayer } from "./placeDrawFilmLayer";
import { renderDrawFilmLayer } from "./renderDrawFilmLayer";
import { sampleDrawFilmLayer } from "./sampleDrawFilmLayer";

/**
 * Place, draw and hold one layer drawn before the shown one: a plate under the
 * `graphics` render mode, applied after the layer's feeds were drawn, or a
 * beauty layer with its samples. Then tell `held` the camera it was drawn
 * through.
 */
export async function holdDrawFilmLayer<
  TRenderer extends AutoMovieRenderDrawFilm.IRenderer = THREE.WebGLRenderer,
>(
  props: AutoMovieRenderDrawFilm.IProps<TRenderer>,
  drawing: AutoMovieRenderDraw.ICompositeLayer,
): Promise<void> {
  props.restore();
  props.configureRaster();
  let camera: THREE.Camera;
  if (props.shade === "graphics") {
    await placeDrawFilmLayer(props, drawing.layer)(props.seconds);
    camera = props.camera(props.seconds);

    // The plate's holdouts apply after the layer's feeds were drawn.
    const mode: IAutoMovieRenderModeHandle = applyRenderMode(
      props.scene.scene,
      "graphics",
    );
    try {
      renderDrawFilmLayer(props, camera, undefined);
    } finally {
      mode.restore();
    }
  } else {
    const sampled: IAutoMovieFilmOptics | undefined =
      await sampleDrawFilmLayer(props, drawing.layer);
    props.configureRaster();
    camera = props.camera(props.seconds);
    renderDrawFilmLayer(props, camera, sampled);
  }
  props.beauty.hold(drawing.slot);
  props.held?.(camera);
}
