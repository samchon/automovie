import type { IAutoMovieFilmOptics } from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderDraw } from "../../draw/AutoMovieRenderDraw";
import type { AutoMovieRenderDrawFilm } from "../../draw/AutoMovieRenderDrawFilm";
import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import { applyRenderPass } from "../render-passes/applyRenderPass";
import { readPassTraits } from "../render-passes/readPassTraits";
import { placeDrawFilmLayer } from "./placeDrawFilmLayer";
import { renderDrawFilmLayer } from "./renderDrawFilmLayer";
import { sampleDrawFilmLayer } from "./sampleDrawFilmLayer";

/**
 * Place, draw and hold one layer drawn before the shown one: with its samples
 * for a pass that averages them, and under the picture's pass, applied after
 * the layer's feeds were drawn. Then tell `held` the camera it was drawn
 * through.
 */
export async function holdDrawFilmLayer<
  TRenderer extends AutoMovieRenderDrawFilm.IRenderer = THREE.WebGLRenderer,
>(
  props: AutoMovieRenderDrawFilm.IProps<TRenderer>,
  drawing: AutoMovieRenderDraw.ICompositeLayer,
  place?: AutoMovieRenderDraw.IPreparedPicture["place"],
): Promise<void> {
  props.restore();
  props.configureRaster();
  let sampled: IAutoMovieFilmOptics | undefined;
  if (readPassTraits(props.pass).samples) {
    sampled = await sampleDrawFilmLayer(props, drawing.layer, place);
    props.configureRaster();
  } else await placeDrawFilmLayer(props, drawing.layer, place)(props.seconds);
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
