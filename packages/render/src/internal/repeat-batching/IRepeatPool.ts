import type * as THREE from "three";

/** The instanced meshes that a renderer lends to one draw after another. */
export interface IRepeatPool {
  /** One for each group of a draw, in the order in which the groups are met. */
  readonly batches: THREE.InstancedMesh[];

  /** What a mesh holds between two draws, so that it keeps nothing of a scene. */
  readonly geometry: THREE.BufferGeometry;
  readonly material: THREE.Material;
}
