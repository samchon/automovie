import type * as THREE from "three";

/**
 * What brings a canvas drawn with several pixels a side down to one: the copy it
 * is read from and the quad that averages it.
 *
 * {@link createDisplayReduction} opens one, {@link reduceDisplay} draws through
 * it and {@link disposeDisplayReduction} releases it.
 */
export interface IDisplayReduction {
  /** The canvas's copy at its drawn size, or null before the first use. */
  source: THREE.FramebufferTexture | null;

  /** The full-frame quad carrying the average. */
  readonly quad: THREE.Mesh<THREE.PlaneGeometry, THREE.RawShaderMaterial>;

  /** The scene holding only the quad. */
  readonly frame: THREE.Scene;

  /** A camera the quad's clip-space vertices ignore; `render` needs one. */
  readonly camera: THREE.OrthographicCamera;
}
