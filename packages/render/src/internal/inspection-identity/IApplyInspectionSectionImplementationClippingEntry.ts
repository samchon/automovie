import * as THREE from "three";

/**
 * A material's clipping planes and intersection mode before a section applied.
 */
export interface IApplyInspectionSectionImplementationClippingEntry {
  planes: THREE.Plane[] | null;
  intersection: boolean;
}
