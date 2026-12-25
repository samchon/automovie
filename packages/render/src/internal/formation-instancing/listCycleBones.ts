import * as THREE from "three";

import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import type { IFormationClipBone } from "./IFormationClipBone";

/**
 * Extract parent-child bone segments for a baked crowd prototype at rest.
 *
 * Skinned meshes contribute every bone whose parent is also in its skeleton;
 * rigid part hierarchies contribute every mesh whose nearest ancestor mesh is
 * another part of the prototype. Positions are stored in the prototype's
 * world-rest space so each baked cycle row maps them directly to their posed
 * prototype positions.
 */
export function listCycleBones(
  root: THREE.Object3D,
  parts: readonly THREE.Mesh[],
  joints: readonly (number | null)[],
): readonly IFormationClipBone[] {
  const bones: IFormationClipBone[] = [];
  const seenSkeletonRows: Set<number> = new Set();
  const from: THREE.Vector3 = new THREE.Vector3();
  const to: THREE.Vector3 = new THREE.Vector3();

  for (const [partIndex, mesh] of parts.entries()) {
    const firstRow: number | null = joints[partIndex] ?? null;
    if (firstRow === null || !isSkinnedMesh(mesh) || seenSkeletonRows.has(firstRow))
      continue;
    seenSkeletonRows.add(firstRow);
    const skeletonBones: readonly THREE.Bone[] = mesh.skeleton.bones;
    const indexOf: Map<THREE.Object3D, number> = new Map(
      skeletonBones.map((bone: THREE.Bone, index: number): [THREE.Object3D, number] => [
        bone,
        index,
      ]),
    );
    for (const [childIndex, bone] of skeletonBones.entries()) {
      const parentIndex: number | undefined =
        bone.parent === null ? undefined : indexOf.get(bone.parent);
      if (parentIndex === undefined) continue;
      from.setFromMatrixPosition(skeletonBones[parentIndex]!.matrixWorld);
      to.setFromMatrixPosition(bone.matrixWorld);
      bones.push({
        parent: firstRow + parentIndex,
        child: firstRow + childIndex,
        from: [from.x, from.y, from.z],
        to: [to.x, to.y, to.z],
      });
    }
  }

  // Rigid-part prototypes without a skeleton connect parent and child part meshes.
  const partIndexOf: Map<THREE.Object3D, number> = new Map(
    parts.map((mesh: THREE.Mesh, index: number): [THREE.Object3D, number] => [
      mesh,
      index,
    ]),
  );
  for (const [childIndex, mesh] of parts.entries()) {
    if (joints[childIndex] !== null) continue;
    let cursor: THREE.Object3D | null = mesh.parent;
    while (cursor !== null && cursor !== root) {
      const parentIndex: number | undefined = partIndexOf.get(cursor);
      if (parentIndex !== undefined) {
        from.setFromMatrixPosition(parts[parentIndex]!.matrixWorld);
        to.setFromMatrixPosition(mesh.matrixWorld);
        bones.push({
          parent: parentIndex,
          child: childIndex,
          from: [from.x, from.y, from.z],
          to: [to.x, to.y, to.z],
        });
        break;
      }
      cursor = cursor.parent;
    }
  }
  return bones;
}
