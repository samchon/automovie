import type * as THREE from "three";

/** What one renderer keeps to draw the lines of cartoons. */
export interface ICartoonStage {
  /** View depth in metres and body number of every pixel. */
  readonly bodies: THREE.WebGLRenderTarget;

  /** The line program, which multiplies the picture under it. */
  readonly material: THREE.RawShaderMaterial;

  /** The scene holding only the full-frame quad. */
  readonly frame: THREE.Scene;

  /** The full-frame quad. */
  readonly quad: THREE.Mesh<THREE.PlaneGeometry, THREE.RawShaderMaterial>;

  /** A camera the quad's clip-space vertices ignore. */
  readonly camera: THREE.OrthographicCamera;
}
