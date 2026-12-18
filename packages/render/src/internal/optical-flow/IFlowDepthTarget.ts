import type * as THREE from "three";

/** The float target forward flow draws depth into, kept while its size holds. */
export interface IFlowDepthTarget {
  /** The target, replaced when the raster changes. */
  target: THREE.WebGLRenderTarget | undefined;
}
