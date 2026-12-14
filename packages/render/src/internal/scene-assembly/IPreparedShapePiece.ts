import type * as THREE from "three";

/**
 * One drawn piece of a part in one instance: the mesh as drawn and the
 * prepared template geometry it shared at build, the pair the copy-on-write
 * ownership check compares (#5154).
 */
export interface IPreparedShapePiece {
  /** The piece's live mesh; its geometry is replaced on first rewrite. */
  readonly mesh: THREE.Mesh;

  /** The template geometry the piece shared at build. */
  readonly geometry: THREE.BufferGeometry;
}
