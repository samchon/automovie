import type * as THREE from "three";

/** One matrix of a baked cycle: what carries a vertex at rest with a mesh or with a joint of its skin. */
export interface ICycleRow {
  /** Name of the mesh, with that of the joint for a skin. */
  readonly name: string;

  /** Write the matrix from the world at rest to where the model stands now. */
  readonly read: (out: THREE.Matrix4) => THREE.Matrix4;
}
