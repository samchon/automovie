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
 * beauty layer with its samples.
 */
export async function holdDrawFilmLayer<
  TRenderer extends AutoMovieRenderDrawFilm.IRenderer = THREE.WebGLRenderer,
>(
  props: AutoMovieRenderDrawFilm.IProps<TRenderer>,
  drawing: AutoMovieRenderDraw.ICompositeLayer,
): Promise<void> {
  props.restore();
  props.configureRaster();
  if (props.shade === "graphics") {
    await placeDrawFilmLayer(props, drawing.layer)(props.seconds);

    // The plate's holdouts apply after the layer's feeds were drawn.
    const mode: IAutoMovieRenderModeHandle = applyRenderMode(
      props.scene.scene,
      "graphics",
    );
    try {
      renderDrawFilmLayer(props, props.camera(props.seconds), undefined);
    } finally {
      mode.restore();
    }
  } else {
    const sampled: IAutoMovieFilmOptics | undefined =
      await sampleDrawFilmLayer(props, drawing.layer);
    props.configureRaster();
    renderDrawFilmLayer(props, props.camera(props.seconds), sampled);
  }
  props.beauty.hold(drawing.slot);
}
