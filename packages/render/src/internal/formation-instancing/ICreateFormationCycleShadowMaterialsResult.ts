import * as THREE from "three";

export interface ICreateFormationCycleShadowMaterialsResult {
  depth: THREE.MeshDepthMaterial;
  distance: THREE.MeshDistanceMaterial;
  beforeDraw: (
    material: THREE.Material,
    paletteMaterial: THREE.Material,
  ) => void;
  dispose: () => void;
}
