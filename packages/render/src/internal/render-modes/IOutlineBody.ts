import type * as THREE from "three";

/** A mesh and the numbers its copies have in the picture of bodies. */
export interface IOutlineBody {
  /** The mesh. A morph region names its own piece under its part's number. */
  readonly mesh: THREE.Mesh;

  /** The number of the first copy. */
  readonly first: number;
}
