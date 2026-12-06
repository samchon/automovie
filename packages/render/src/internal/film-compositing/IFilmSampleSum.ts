import type * as THREE from "three";

/**
 * The running sum of one second's sub-frame samples, which the film response
 * stage averages for a shutter's motion blur and a lens's depth of field.
 *
 * {@link createFilmSampleSum} opens one, {@link addFilmSample} renders and adds
 * each sample, and {@link disposeFilmSampleSum} releases it.
 */
export interface IFilmSampleSum {
  /**
   * The two ping-pong sum targets, or null before the first sample at this
   * raster.
   */
  sums: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget] | null;

  /**
   * The accumulation program.
   */
  readonly material: THREE.RawShaderMaterial;

  /**
   * The full-frame quad the program draws.
   */
  readonly quad: THREE.Mesh<THREE.PlaneGeometry, THREE.RawShaderMaterial>;

  /**
   * The scene holding only the quad.
   */
  readonly frame: THREE.Scene;

  /**
   * A camera the quad's clip-space vertices ignore; `render` needs one.
   */
  readonly camera: THREE.OrthographicCamera;
}
