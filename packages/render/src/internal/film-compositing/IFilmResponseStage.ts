import type * as THREE from "three";

import type { IFilmMediumPass } from "../volumetric-lighting/IFilmMediumPass";
import type { IFilmLookTextures } from "./IFilmLookTextures";
import type { IFilmSampleSum } from "./IFilmSampleSum";
import type { IFilmTargets } from "./IFilmTargets";

/**
 * The beauty stage of a directly rendered film: the targets, programs and
 * shared uniform values that draw a scene's linear light and give it a
 * camera's response.
 *
 * {@link createFilmResponseStage} opens one, {@link drawFilmResponseStage}
 * draws through it, {@link accumulateFilmResponseSample} adds a sub-frame
 * sample and {@link disposeFilmResponseStage} releases it.
 */
export interface IFilmResponseStage {
  /** The targets of the current raster, or null before the first draw with optics. */
  targets: IFilmTargets | null;

  /** The tables of the look drawn last, or null before the first. */
  look: IFilmLookTextures | null;

  /** One black texel the final pass's glare sampler reads while nothing glares. */
  readonly blank: THREE.DataTexture;

  /** The full-frame quad every pass draws, carrying the pass's program. */
  readonly quad: THREE.Mesh<THREE.PlaneGeometry, THREE.RawShaderMaterial>;

  /** The scene holding only the quad. */
  readonly frame: THREE.Scene;

  /** A camera the quad's clip-space vertices ignore; `render` needs one. */
  readonly camera: THREE.OrthographicCamera;

  /** The pyramid step program. */
  readonly downsample: THREE.RawShaderMaterial;

  /** The separable Gaussian program. */
  readonly blur: THREE.RawShaderMaterial;

  /** The program that adds one kernel's blur to their sum by its weight. */
  readonly gather: THREE.RawShaderMaterial;

  /** The final response program. */
  readonly final: THREE.RawShaderMaterial;

  /** The running sum of a sampled second's sub-frame samples. */
  readonly sum: IFilmSampleSum;

  /** The participating medium's march over the linear light. */
  readonly medium: IFilmMediumPass;

  /** The blur's texel step, shared by its uniform. */
  readonly step: THREE.Vector2;

  /** The blur's kernel weights, shared by its uniform. */
  readonly weights: number[];

  /** The sensor response matrix, shared by the final pass's uniform. */
  readonly response: THREE.Matrix3;

  /** The grade's slope, shared by the final pass's uniform. */
  readonly slope: THREE.Vector3;

  /** The grade's offset, shared by the final pass's uniform. */
  readonly offset: THREE.Vector3;

  /** The grade's power, shared by the final pass's uniform. */
  readonly power: THREE.Vector3;
}
