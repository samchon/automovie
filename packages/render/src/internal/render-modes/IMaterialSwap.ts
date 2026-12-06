import type * as THREE from "three";

import type { RenderModeMesh } from "./RenderModeMesh";

/**
 * One mesh whose material a pass replaced, and the material or group it drew
 * before, restored when the pass ends.
 */
export interface IMaterialSwap {
  /** Mesh drawing the pass material until restore. */
  mesh: RenderModeMesh;

  /** Original material or material group restored onto the mesh. */
  material: THREE.Material | THREE.Material[];
}
