import type * as THREE from "three";

/** One material source on a drawn mesh that a loose part stands for. */
export interface IMaterialSlot {
  /** The drawn mesh that owns the material. */
  readonly mesh: THREE.Mesh;

  /** Index into `mesh.material` when it is an array, or `0` for a single material. */
  readonly index: number;
}
