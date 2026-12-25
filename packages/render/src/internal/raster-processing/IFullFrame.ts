import type * as THREE from "three";

/** One quad that covers the whole target, in a scene of its own, and the camera to render it with. */
export interface IFullFrame<Material extends THREE.Material> {
  /** The quad, whose material is the program that writes the pixels. */
  readonly quad: THREE.Mesh<THREE.PlaneGeometry, Material>;

  /** The scene holding only the quad. */
  readonly frame: THREE.Scene;

  /** The camera whose clip space the quad fills. */
  readonly camera: THREE.OrthographicCamera;
}
