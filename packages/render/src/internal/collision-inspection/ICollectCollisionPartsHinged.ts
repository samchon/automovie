import * as THREE from "three";

/**
 * A built model some of whose parts moved apart since build, and its parts'
 * rigid groups (`AutoMovieRenderCollisionSource.assemblyGroups`).
 */
export interface ICollectCollisionPartsHinged {
  root: THREE.Object3D;
  groups: readonly ReadonlySet<THREE.Object3D>[];
}
