import * as THREE from "three";

/** A mesh recoloured for inspection and the material it wore before. */
export interface IColorInspectionObjectsImplementationSwap {
  mesh: THREE.Mesh;
  prior: THREE.Material | THREE.Material[];
}
