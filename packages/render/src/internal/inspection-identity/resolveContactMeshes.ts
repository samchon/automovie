import type { Mesh, Object3D } from "three";

import { isDisplayed } from "../camera-inspection/isDisplayed";
import { readCollisionIntangible } from "../collision-inspection/readCollisionIntangible";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import { isMesh } from "../three-kinds/isMesh";

/** The displayed, tangible meshes of one object that a contact may touch. */
export function resolveContactMeshes(
  scene: Object3D,
  object: Object3D,
): readonly Mesh[] {
  if (!isDisplayed(scene, object)) return [];
  const meshes: Mesh[] = [];
  const stack: Object3D[] = [object];
  while (stack.length > 0) {
    const current: Object3D = stack.pop()!;
    if (!current.visible || readCollisionIntangible(current)) continue;
    if (isMesh(current)) {
      if (!isInstancedMesh(current)) meshes.push(current);
      continue;
    }
    for (let i: number = current.children.length - 1; i >= 0; --i)
      stack.push(current.children[i]!);
  }
  return meshes;
}
