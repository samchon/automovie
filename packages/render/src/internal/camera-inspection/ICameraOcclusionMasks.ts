import type * as THREE from "three";

/** The scratch target and the white and black mask materials. */
export interface ICameraOcclusionMasks {
  /** Scratch framebuffer the size of the subject's region. */
  target: THREE.WebGLRenderTarget;

  /** Unlit white material for the required subject. */
  white: THREE.MeshBasicMaterial;

  /** Unlit black material for every other drawable. */
  black: THREE.MeshBasicMaterial;
}
