import type * as THREE from "three";

import type { IFilmHaze } from "./IFilmHaze";

/**
 * The film response stage's participating-medium pass: what it keeps between
 * draws, which is only its compiled programs and its march target.
 *
 * {@link createFilmMediumPass} opens one, {@link applyFilmMediumPass} marches a
 * scene's medium over a linear target and {@link disposeFilmMediumPass}
 * releases it.
 */
export interface IFilmMediumPass {
  /**
   * The march output, or null before the first medium draw.
   */
  target: THREE.WebGLRenderTarget | null;

  /**
   * March programs by count of media and light signature.
   */
  readonly programs: Map<string, THREE.RawShaderMaterial>;

  /** What surfaces drawn after a march read, by count of media. */
  readonly hazes: Map<number, IFilmHaze>;

  /**
   * The copy program writing the march back over the linear colour.
   */
  readonly copy: THREE.RawShaderMaterial;

  /**
   * The full-frame quad.
   */
  readonly quad: THREE.Mesh<THREE.PlaneGeometry, THREE.Material>;

  /**
   * The scene holding only the quad.
   */
  readonly frame: THREE.Scene;

  /**
   * A camera the quad's clip-space vertices ignore.
   */
  readonly camera: THREE.OrthographicCamera;
}
