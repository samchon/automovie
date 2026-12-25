import type * as THREE from "three";

/** One triangle of a skin between a joint at rest and a moved one. */
export interface ITurnedPatch {
  /** Its three corners at rest, metres. */
  readonly corners: readonly THREE.Vector3[];

  /** Weight of the moved joint at each corner. The rest is the weight of the other. */
  readonly shares: readonly number[];

  /** What the moved joint does to a point at rest. */
  readonly motion: THREE.Matrix4;
}
