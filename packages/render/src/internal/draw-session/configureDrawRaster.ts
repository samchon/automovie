import type * as THREE from "three";

import type { IDrawRasterRenderer } from "./IDrawRasterRenderer";

/**
 * Set Draw's clear alpha and restore its full raster viewport.
 *
 * Three's `setSize` writes both canvas dimensions and resets the viewport on
 * every call. When the renderer, canvas and drawing buffer already hold the
 * requested physical raster with stock clears, only the viewport is restored,
 * so a delivery at one size writes the canvas once.
 *
 * @param renderer The session's renderer.
 * @param width Physical raster width in pixels.
 * @param height Physical raster height in pixels.
 * @param size Scratch the renderer's logical size is read into.
 * @param clearAlpha Alpha the default framebuffer clears to.
 * @param resetCanvas Whether the canvas must be reset even at the same size.
 */
export function configureDrawRaster(
  renderer: IDrawRasterRenderer,
  width: number,
  height: number,
  size: THREE.Vector2,
  clearAlpha: 0 | 1,
  resetCanvas: boolean,
): void {
  renderer.setClearAlpha(clearAlpha);
  const canvas: IDrawRasterRenderer["domElement"] = renderer.domElement;
  const context: ReturnType<IDrawRasterRenderer["getContext"]> =
    renderer.getContext();
  renderer.getSize(size);
  if (
    resetCanvas ||
    renderer.xr.isPresenting ||
    renderer.getRenderTarget() !== null ||
    renderer.getPixelRatio() !== 1 ||
    renderer.getScissorTest() ||
    !renderer.autoClear ||
    !renderer.autoClearColor ||
    !renderer.autoClearDepth ||
    !renderer.autoClearStencil ||
    size.x !== width ||
    size.y !== height ||
    canvas.width !== width ||
    canvas.height !== height ||
    context.drawingBufferWidth !== width ||
    context.drawingBufferHeight !== height
  ) {
    renderer.setSize(width, height, false);
    return;
  }

  // The full clear replaces the canvas reset. Three sizes transmission from
  // this viewport, including when an earlier pass changed it at the same size.
  renderer.setViewport(0, 0, width, height);
}
