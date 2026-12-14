import type { Mesh, Object3D } from "three";

import { isDisplayed } from "../camera-inspection/isDisplayed";
import { readCollisionIntangible } from "../collision-inspection/readCollisionIntangible";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import { isMesh } from "../three-kinds/isMesh";
import { POLYGON_CONTACT_PARTS } from "./POLYGON_CONTACT_PARTS";
import { contactPartOwnsSocket } from "./contactPartOwnsSocket";

/**
 * Resolve one side of a contact allowance to its displayed, non-instanced
 * meshes. An explicitly nominated part must own the bound socket; an implicit
 * prop container resolves to every displayed solid mesh it carries.
 */
export function resolveContactMeshes(
  scene: Object3D,
  explicit: Object3D | undefined,
  socket: Object3D,
  joints: readonly string[] | undefined,
): readonly Mesh[] {
  if (explicit !== undefined) {
    if (
      !isMesh(explicit) ||
      isInstancedMesh(explicit) ||
      !contactPartOwnsSocket(explicit, socket, joints) ||
      !isDisplayed(scene, explicit)
    )
      return [];
    return [explicit];
  }
  const direct: Object3D = POLYGON_CONTACT_PARTS.get(socket) ?? socket;
  if (isMesh(direct)) {
    if (
      isInstancedMesh(direct) ||
      !contactPartOwnsSocket(direct, socket, joints) ||
      !isDisplayed(scene, direct)
    )
      return [];
    return [direct];
  }
  if (!isDisplayed(scene, socket) || readCollisionIntangible(socket))
    return [];
  const meshes: Mesh[] = [];
  const stack: Object3D[] = [socket];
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
