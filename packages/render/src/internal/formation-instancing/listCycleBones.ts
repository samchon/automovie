import * as THREE from "three";

import { isBone } from "../three-kinds/isBone";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import type { IFormationClipBone } from "./IFormationClipBone";

/**
 * Extract parent-child bone segments for a baked crowd prototype at rest.
 *
 * Skinned meshes contribute every bone whose parent is also in its skeleton;
 * rigid articulated parts associate each mesh with its nearest ancestor
 * `THREE.Bone` below `root` (or the mesh itself when nested without bones) and
 * connect parent and child carriers using their baked part rows and rest world
 * joint positions.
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
    if (
      firstRow === null ||
      !isSkinnedMesh(mesh) ||
      seenSkeletonRows.has(firstRow)
    )
      continue;
    seenSkeletonRows.add(firstRow);
    const skeletonBones: readonly THREE.Bone[] = mesh.skeleton.bones;
    const indexOf: Map<THREE.Object3D, number> = new Map(
      skeletonBones.map(
        (bone: THREE.Bone, index: number): [THREE.Object3D, number] => [
          bone,
          index,
        ],
      ),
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

  // Rigid articulated parts attach as leaf meshes under their link Bones (or
  // nested meshes without bones); map each carrier node to its baked part row.
  const carrierPart: Map<THREE.Object3D, number> = new Map();
  for (const [partIndex, mesh] of parts.entries()) {
    if (joints[partIndex] !== null) continue;
    const carrier: THREE.Object3D = carrierNodeOf(mesh, root);
    if (!carrierPart.has(carrier)) carrierPart.set(carrier, partIndex);
  }
  for (const [carrier, childRow] of carrierPart) {
    let cursor: THREE.Object3D | null = carrier.parent;
    while (cursor !== null && cursor !== root) {
      const parentRow: number | undefined = carrierPart.get(cursor);
      if (parentRow !== undefined) {
        from.setFromMatrixPosition(cursor.matrixWorld);
        to.setFromMatrixPosition(carrier.matrixWorld);
        bones.push({
          parent: parentRow,
          child: childRow,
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

/** Nearest ancestor `THREE.Bone` below `root`, or `mesh` itself when none exists. */
function carrierNodeOf(mesh: THREE.Mesh, root: THREE.Object3D): THREE.Object3D {
  for (
    let cursor: THREE.Object3D | null = mesh.parent;
    cursor !== null && cursor !== root;
    cursor = cursor.parent
  )
    if (isBone(cursor)) return cursor;
  return mesh;
}
