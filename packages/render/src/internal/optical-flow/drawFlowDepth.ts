import * as THREE from "three";

import { setPlainRendererState } from "../raster-processing/setPlainRendererState";
import type { IPrimaryFailure } from "../render-modes/IPrimaryFailure";
import { applyRenderMode } from "../render-modes/applyRenderMode";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import type { IFlowDepthTarget } from "./IFlowDepthTarget";

/**
 * Draw the scene's reciprocal camera-space depth into the float target, as
 * the depth pass's `relative` range draws it before normalizing, and read it
 * back bottom-up.
 *
 * The renderer's framebuffer selection, raster rectangle, clear and
 * tone-mapping state are restored, every independent restoration attempted
 * after a failure.
 */
export function drawFlowDepth(
  holder: IFlowDepthTarget,
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  width: number,
  height: number,
): Float32Array {
  if (renderer.getContext().getExtension("EXT_color_buffer_float") === null)
    throw new Error(
      "Reading depth back needs EXT_color_buffer_float, which this WebGL2 context does not offer.",
    );
  if (
    holder.target === undefined ||
    holder.target.width !== width ||
    holder.target.height !== height
  ) {
    holder.target?.dispose();
    holder.target = new THREE.WebGLRenderTarget(width, height, {
      format: THREE.RGBAFormat,
      type: THREE.FloatType,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthBuffer: true,
      stencilBuffer: false,
      generateMipmaps: false,
      colorSpace: THREE.NoColorSpace,
    });
  }
  const target: THREE.WebGLRenderTarget = holder.target;
  const pixels: Float32Array = new Float32Array(width * height * 4);
  const mode: ReturnType<typeof applyRenderMode> = applyRenderMode(
    scene,
    "depth",
    { values: { range: "relative" } },
  );
  let restore: (() => void) | undefined;
  let primary: IPrimaryFailure | undefined;
  try {
    // A pixel nothing covers reads zero reciprocal.
    restore = setPlainRendererState(renderer, 1);
    renderer.setRenderTarget(target);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, width, height);
    renderer.render(scene, camera);
    renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels);
  } catch (error) {
    primary = { error };
  }
  const operations: (() => void)[] = [
    restore ?? ((): void => {}),
    mode.restore,
  ];
  if (primary !== undefined) restoreRenderModeState(operations, primary);
  else restoreRenderModeState(operations);
  return pixels;
}
