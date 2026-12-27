import type { IAutoMovieFilmOptics } from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderDraw } from "../../draw/AutoMovieRenderDraw";
import type { AutoMovieRenderDrawFilm } from "../../draw/AutoMovieRenderDrawFilm";
import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import { applyRenderPass } from "../render-passes/applyRenderPass";
import { renderDrawFilmLayer } from "./renderDrawFilmLayer";

/**
 * Draw one placed layer before the shown one under the picture's pass, applied
 * after the layer's feeds were drawn, and hold it. Then tell `held` the camera it
 * was drawn through.
 */
export function paintDrawFilmLayer<
  TRenderer extends AutoMovieRenderDrawFilm.IRenderer = THREE.WebGLRenderer,
>(
  props: AutoMovieRenderDrawFilm.IProps<TRenderer>,
  drawing: AutoMovieRenderDraw.ICompositeLayer,
  sampled: IAutoMovieFilmOptics | undefined,
): void {
  const camera: THREE.Camera = props.camera(props.seconds);
  const applied: IAutoMovieRenderModeHandle = applyRenderPass(
    props.scene.scene,
    props.pass,
    props.values,
  );
  try {
    renderDrawFilmLayer(props, camera, sampled);
  } finally {
    applied.restore();
  }
  props.beauty.hold(drawing.slot);
  props.held?.(camera);
}
