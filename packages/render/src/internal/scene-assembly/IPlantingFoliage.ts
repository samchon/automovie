import type * as THREE from "three";

/** The leaf prototype every leaf instance of one planting bed draws. */
export interface IPlantingFoliage {
  /** Unit plane scaled per instance by the leaf's own size. */
  geometry: THREE.PlaneGeometry;

  /** Leaf material, owned by the bed only when the caller supplied none. */
  material: THREE.Material;
}
