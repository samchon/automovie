import type * as THREE from "three";

/** The posed vertices of a skin for one read, in the frame of its mesh. */
export interface ISkinnedVertexRead {
  /** Write the place of a vertex into `target`. */
  read(index: number, target: THREE.Vector3): THREE.Vector3;

  /** Farthest that the engine's own blend may put a vertex from it along an axis, metres. */
  tolerance: number;
}
