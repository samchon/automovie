import * as THREE from "three";

/**
 * Shadow materials of meshes that let some light through and have none of their
 * own. Three otherwise draws an untextured mesh with a pair it shares with every
 * opaque one, which must not learn to let light through.
 */
export const BLENDED_PROJECTIONS: {
  readonly depth: THREE.MeshDepthMaterial;
  readonly distance: THREE.MeshDistanceMaterial;
} = {
  depth: new THREE.MeshDepthMaterial(),
  distance: new THREE.MeshDistanceMaterial(),
};
