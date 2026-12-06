import type * as THREE from "three";

/**
 * The mannequin's head module: its group, its mesh and the mesh's bounds.
 */
export interface IHumanPolygonHead {
  /** The head module's group. */
  headObject: THREE.Group;

  /** The head's mesh. */
  headMesh: THREE.Mesh;

  /** The head mesh's bounding box. */
  headBox: THREE.Box3;
}
