import type * as THREE from "three";

/** The pictures one placed second reuses across the audits of its subjects. */
export interface ICameraOcclusionScratch {
  /** The subject alone. */
  readonly isolated: THREE.WebGLRenderTarget;

  /** The whole scene. */
  readonly whole: THREE.WebGLRenderTarget;
}
