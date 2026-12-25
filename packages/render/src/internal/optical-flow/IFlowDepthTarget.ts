import type * as THREE from "three";

/** The float target depth is drawn into for reading, kept while its size holds. */
export interface IFlowDepthTarget {
  /** The target, replaced when the raster changes. */
  target: THREE.WebGLRenderTarget | undefined;

  /** Grow-only readback scratch buffer (`>= width * height * 4`), reused across calls. */
  pixels?: Float32Array;
}
