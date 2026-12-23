import type * as THREE from "three";

/** What one renderer keeps to draw the lines of cartoons. */
export interface ICartoonStage {
  /** View depth in metres and body number of every pixel. */
  readonly bodies: THREE.WebGLRenderTarget;

  /** Two pictures of marks that the line programs hand to one another. */
  readonly marks: readonly [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];

  /**
   * The line programs in the order that they run. The last one multiplies the
   * picture under it. They share their uniform values.
   */
  readonly materials: readonly THREE.RawShaderMaterial[];

  /** The scene holding only the full-frame quad. */
  readonly frame: THREE.Scene;

  /** The full-frame quad. */
  readonly quad: THREE.Mesh<THREE.PlaneGeometry, THREE.RawShaderMaterial>;

  /** A camera the quad's clip-space vertices ignore. */
  readonly camera: THREE.OrthographicCamera;
}
