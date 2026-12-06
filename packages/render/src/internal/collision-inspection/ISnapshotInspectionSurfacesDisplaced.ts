import * as THREE from "three";

/**
 * Displacement fields of the stock materials that have a displacement map.
 */
export interface ISnapshotInspectionSurfacesDisplaced extends THREE.Material {
  /**
   * Scale of the map's value, local units.
   */
  readonly displacementScale?: number;

  /**
   * Offset added after scaling, local units.
   */
  readonly displacementBias?: number;
}
