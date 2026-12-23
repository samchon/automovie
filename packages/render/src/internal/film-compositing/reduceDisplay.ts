import * as THREE from "three";

import type { AutoMovieRenderFilmDisplay } from "../../scene/lighting/AutoMovieRenderFilmDisplay";
import { captureFramebufferRestore } from "../raster-processing/captureFramebufferRestore";
import type { IDisplayReduction } from "./IDisplayReduction";
import { copyDisplayToTexture } from "./copyDisplayToTexture";

/**
 * Average each `factor`-by-`factor` block of the canvas, counted from its lower
 * left corner, and write the picture of `width` by `height` pixels into that
 * corner. The rest of the canvas keeps what was drawn there. The renderer's
 * target, viewport, scissor and clear policy are restored before it returns or
 * throws.
 */
export function reduceDisplay(
  reduction: IDisplayReduction,
  props: AutoMovieRenderFilmDisplay.IReduceProps,
): void {
  const { renderer, factor, width, height }: typeof props = props;
  const drawn: THREE.Vector2 = renderer.getDrawingBufferSize(
    new THREE.Vector2(),
  );
  if (factor < 1 || factor % 1 !== 0)
    throw new RangeError(
      `A pixel averages a whole number of drawn pixels a side, but got ${factor}`,
    );
  if (width * factor > drawn.x || height * factor > drawn.y)
    throw new RangeError(
      `A ${width}x${height} picture of ${factor} drawn pixels a side needs a ${width * factor}x${height * factor} canvas, not ${drawn.x}x${drawn.y}`,
    );
  if (
    reduction.source === null ||
    reduction.source.image.width !== drawn.x ||
    reduction.source.image.height !== drawn.y
  ) {
    reduction.source?.dispose();
    reduction.source = new THREE.FramebufferTexture(drawn.x, drawn.y);
  }
  const restore: () => void = captureFramebufferRestore(renderer);
  const autoClear: boolean = renderer.autoClear;
  try {
    copyDisplayToTexture(renderer, reduction.source);
    reduction.quad.material.uniforms.source!.value = reduction.source;
    reduction.quad.material.uniforms.factor!.value = factor;
    // The renderer states its viewport in pixels of the page.
    const ratio: number = renderer.getPixelRatio();
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, width / ratio, height / ratio);
    renderer.autoClear = false;
    renderer.render(reduction.frame, reduction.camera);
  } finally {
    renderer.autoClear = autoClear;
    restore();
  }
}
