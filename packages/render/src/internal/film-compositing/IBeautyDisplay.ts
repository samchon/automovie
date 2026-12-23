import type * as THREE from "three";

/**
 * The multisampled frame a scene without optics is drawn into, and the quad
 * that copies it to the host's target.
 *
 * {@link createBeautyDisplay} opens one, {@link drawBeautyDisplay} draws
 * through it and {@link disposeBeautyDisplay} releases it.
 */
export interface IBeautyDisplay {
  /** The frame at the drawn raster, or null before the first draw. */
  target: THREE.WebGLRenderTarget | null;

  /** The full-frame quad carrying the copy. */
  readonly quad: THREE.Mesh<THREE.PlaneGeometry, THREE.RawShaderMaterial>;

  /** The scene holding only the quad. */
  readonly frame: THREE.Scene;

  /** A camera the quad's clip-space vertices ignore; `render` needs one. */
  readonly camera: THREE.OrthographicCamera;
}
