import * as THREE from "three";

/** The renderer state `addFilmSample` restores. */
export interface IFilmSampleSumPrior {
  target: THREE.WebGLRenderTarget | null;
  toneMapping: THREE.ToneMapping;
  exposure: number;
  autoClear: boolean;
}
