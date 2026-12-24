import type * as THREE from "three";

import { collectSceneMeshes } from "../scene-assembly/collectSceneMeshes";
import { isMorphRegionMesh } from "../scene-assembly/isMorphRegionMesh";
import { isBatchedMesh } from "../three-kinds/isBatchedMesh";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";

/**
 * Give every body of a scene that wears `makeOutlineBodyMaterial` its number,
 * from one on, because zero is the background.
 *
 * Every instance and every batched object is a body of its own. A morph region
 * has the number of its part, so the joint between the two is no contour.
 */
export function numberOutlineBodies(scene: THREE.Scene): void {
  const numbers: Map<THREE.Object3D, number> = new Map();
  let next: number = 1;
  for (const mesh of collectSceneMeshes(scene)) {
    const part: number | undefined =
      isMorphRegionMesh(mesh) && mesh.parent !== null
        ? numbers.get(mesh.parent)
        : undefined;
    const body: number = part ?? next;
    if (part === undefined)
      next += isInstancedMesh(mesh)
        ? mesh.instanceMatrix.count
        : isBatchedMesh(mesh)
          ? mesh.maxInstanceCount
          : 1;
    numbers.set(mesh, body);
    for (const material of [mesh.material].flat())
      (material as THREE.ShaderMaterial).uniforms.uBody!.value = body;
  }
}
