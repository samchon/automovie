import type * as THREE from "three";

/** The pictures one placed second reuses across the audits of its subjects. */
export interface ICameraOcclusionScratch {
  /** The subject alone. */
  readonly isolated: THREE.WebGLRenderTarget;

  /** The whole scene. */
  readonly whole: THREE.WebGLRenderTarget;

  /**
   * Borrow a grow-only readback buffer of exact length `length` for the named
   * picture, reusing storage across passes without aliasing `isolated` and `whole`.
   */
  readonly pixels?: (
    kind: "isolated" | "whole",
    length: number,
  ) => Float32Array;
}
