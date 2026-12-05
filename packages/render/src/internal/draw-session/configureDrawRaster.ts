import type * as THREE from "three";

/** Set Draw's clear alpha and restore its full raster viewport. */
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

interface IDrawRasterRenderer extends Pick<
  THREE.WebGLRenderer,
  | "autoClear"
  | "autoClearColor"
  | "autoClearDepth"
  | "autoClearStencil"
  | "getPixelRatio"
  | "getRenderTarget"
  | "getScissorTest"
  | "getSize"
  | "setClearAlpha"
  | "setSize"
  | "setViewport"
> {
  readonly domElement: Pick<THREE.WebGLRenderer["domElement"], "width" | "height">;
  readonly xr: Pick<THREE.WebGLRenderer["xr"], "isPresenting">;
  getContext(): Pick<
    WebGLRenderingContext,
    "drawingBufferWidth" | "drawingBufferHeight"
  >;
}
