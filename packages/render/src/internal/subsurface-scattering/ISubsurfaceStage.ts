import type * as THREE from "three";

/** What one renderer keeps to spread light under surfaces. */
export interface ISubsurfaceStage {
  /** Diffuse light and radii of the scattering surfaces, with their depth. */
  light: THREE.WebGLRenderTarget;

  /** The spread light, with its view depth in alpha. */
  spread: THREE.WebGLRenderTarget;

  /** The blur program. */
  readonly material: THREE.RawShaderMaterial;

  /** The scene holding only the full-frame quad. */
  readonly frame: THREE.Scene;

  /** The full-frame quad. */
  readonly quad: THREE.Mesh<THREE.PlaneGeometry, THREE.RawShaderMaterial>;

  /** A camera the quad's clip-space vertices ignore. */
  readonly camera: THREE.OrthographicCamera;
}
