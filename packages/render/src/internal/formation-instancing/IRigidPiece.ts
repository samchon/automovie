import type * as THREE from "three";

/** One draw of a source part: the whole of it, one of its materials or one of its placements. */
export interface IRigidPiece {
  readonly mesh: THREE.Mesh;

  /** The place of the part among the source parts, which a baked cycle moves it by. */
  readonly part: number;

  readonly material: THREE.Material;

  /** From the vertices of the part to the world at rest. */
  readonly matrix: THREE.Matrix4;

  /** The corners that are drawn. Absent, those of the draw range of the part. */
  readonly range?: { readonly start: number; readonly count: number };

  /** The vertices rest, because the part has a skin or morph targets. */
  readonly frozen: boolean;

  /** The colours of the vertices cannot be read, so they are left out. */
  readonly colorless: boolean;
}
