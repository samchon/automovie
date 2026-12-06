import type * as THREE from "three";

/** The renderer state Draw reads to decide whether its raster must be resized. */
export interface IDrawRasterRenderer extends Pick<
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
