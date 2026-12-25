import type * as THREE from "three";

/**
 * A built model, and its parts grouped by what moved together since build
 * (`AutoMovieRenderCollisionSource.assemblyGroups`).
 */
export interface ICollisionSceneAssembly {
  readonly root: THREE.Object3D;
  readonly groups: readonly ReadonlySet<THREE.Object3D>[];
}
