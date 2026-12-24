import type * as THREE from "three";

/** The translucent boxes of one overlay and the picture height they need. */
export interface IInspectionCubeFills {
  /** One instance for each filled cube, placed by its translation. */
  mesh: THREE.InstancedMesh<THREE.BoxGeometry, THREE.MeshBasicMaterial>;

  /** Picture height in pixels, read by the shader at every draw. */
  height: THREE.IUniform<number>;
}
