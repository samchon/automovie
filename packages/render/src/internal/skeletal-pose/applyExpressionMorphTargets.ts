import type * as THREE from "three";

import { isMesh } from "../three-kinds/isMesh";
import { applyExpressionMorphTargetsToMesh } from "./applyExpressionMorphTargetsToMesh";

/**
 * Reset every sink channel and write the weights onto each morph target under
 * `root` whose name matches exactly or case-insensitively; a mesh without morph
 * targets is skipped.
 */
export function applyExpressionMorphTargets(
  root: THREE.Object3D,
  weights: ReadonlyMap<string, number>,
): void {
  root.traverse((object: THREE.Object3D<THREE.Object3DEventMap>): void => {
    if (isMesh(object)) applyExpressionMorphTargetsToMesh(object, weights);
  });
}
