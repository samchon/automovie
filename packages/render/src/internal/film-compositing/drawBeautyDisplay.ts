import type * as THREE from "three";

import type { IAutoMovieRenderFilmResponseRenderer } from "../../scene/lighting/IAutoMovieRenderFilmResponseRenderer";
import type { IBeautyDisplay } from "./IBeautyDisplay";
import { createBeautyDisplayTarget } from "./createBeautyDisplayTarget";
import { releaseBeautyDisplayTarget } from "./releaseBeautyDisplayTarget";

/**
 * Run `draw` on the display's multisampled frame at `width` by `height`
 * pixels, then copy the resolved picture and its depth over the renderer's
 * current target. The target and clear policy are restored before it returns
 * or throws, and a failed draw copies nothing.
 */
export function drawBeautyDisplay(
  display: IBeautyDisplay,
  props: {
    readonly renderer: IAutoMovieRenderFilmResponseRenderer;
    readonly width: number;
    readonly height: number;
  },
  draw: () => void,
): void {
  const { renderer, width, height }: typeof props = props;
  if (display.target?.width !== width || display.target.height !== height)
    releaseBeautyDisplayTarget(display);
  display.target ??= createBeautyDisplayTarget(width, height);
  const target: THREE.WebGLRenderTarget = display.target;
  const prior: THREE.WebGLRenderTarget | null = renderer.getRenderTarget();
  const autoClear: boolean = renderer.autoClear;
  try {
    renderer.autoClear = true;
    renderer.setRenderTarget(target);
    draw();
    display.quad.material.uniforms.tDisplay!.value = target.texture;
    display.quad.material.uniforms.tDepth!.value = target.depthTexture;
    renderer.setRenderTarget(prior);
    renderer.render(display.frame, display.camera);
  } finally {
    renderer.setRenderTarget(prior);
    renderer.autoClear = autoClear;
  }
}
