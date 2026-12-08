import * as THREE from "three";

/** The renderer state a probe bake restores. */
export interface IBakeFilmProbesImplementationPrior {
  target: THREE.WebGLRenderTarget | null;
  clearColor: THREE.Color;
  clearAlpha: number;
  autoClear: boolean;
  toneMapping: THREE.ToneMapping;
  exposure: number;
  background: THREE.Scene["background"];
  override: THREE.Material | null;
}
