import type * as THREE from "three";

/** The renderer, scene and camera state the response stage restores after a draw. */
export interface IFilmResponseStagePrior {
  /** The renderer's target before the draw. */
  target: THREE.WebGLRenderTarget | null;

  /** The renderer's tone curve before the draw. */
  toneMapping: THREE.ToneMapping;

  /** The renderer's exposure before the draw. */
  exposure: number;

  /** The renderer's clear policy before the draw. */
  autoClear: boolean;

  /** Whether the renderer updated its shadow maps before the draw. */
  shadowUpdate: boolean;

  /** The scene's background before the draw. */
  background: THREE.Scene["background"];

  /** The camera's layer mask before the draw. */
  cameraMask: number;
}
