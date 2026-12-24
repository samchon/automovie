import type * as THREE from "three";

/** The two pictures forward flow keeps of one placed second. */
export interface IFlowTargets {
  /**
   * What each pixel shows, as `makeOutlineBodyMaterial` writes it: the distance
   * from the camera in red, zero where there is nothing, and the body in green.
   */
  readonly bodies: THREE.WebGLRenderTarget;

  /**
   * The clip position of every vertex, one to a texel, zero for a vertex that
   * was not drawn.
   */
  readonly vertices: THREE.WebGLRenderTarget;
}
