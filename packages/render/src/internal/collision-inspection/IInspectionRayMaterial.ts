import type * as THREE from "three";

/** The only material fields used after preparation. */
export interface IInspectionRayMaterial {
  side: THREE.Side;
  name: string | null;
  type: string;
  opaque: boolean;
}
