import type * as THREE from "three";

/** The renderer and scene state the indirect stage restores after a draw. */
export interface IFilmIndirectStagePrior {
  /** The renderer's target before the draw. */
  target: THREE.WebGLRenderTarget | null;

  /** The renderer's clear policy before the draw. */
  autoClear: boolean;

  /** The scene's background before the draw. */
  background: THREE.Scene["background"];

  /** The scene's override material before the draw. */
  override: THREE.Material | null;
}
