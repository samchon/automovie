import type * as THREE from "three";

/** What a practical surface cue replaced on a mesh and what it put there. */
export interface IRestagedMaterial {
  /** The mesh's own material or list, never edited. */
  staged: THREE.Mesh["material"];

  /** What the last cue wrote. Another value means a host staged a new one. */
  written: THREE.Mesh["material"];
}
