import type * as THREE from "three";

/** The float target depth is drawn into for reading, kept while its size holds. */
export interface IFlowDepthTarget {
  /** The target, replaced when the raster changes. */
  target: THREE.WebGLRenderTarget | undefined;
}
