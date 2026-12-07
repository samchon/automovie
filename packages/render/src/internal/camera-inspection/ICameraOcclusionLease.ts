import type * as THREE from "three";

import type { ICameraOcclusionScratch } from "./ICameraOcclusionScratch";

/**
 * Picture scratch bound to the renderer that draws its masks.
 *
 * A mask pass on another renderer owns its own scratch, so no GPU resource
 * crosses renderer ownership.
 */
export interface ICameraOcclusionLease {
  /** Renderer the scratch resources are drawn by. */
  renderer: THREE.WebGLRenderer;

  /** Mask resources of the placed picture. */
  scratch: ICameraOcclusionScratch;
}
