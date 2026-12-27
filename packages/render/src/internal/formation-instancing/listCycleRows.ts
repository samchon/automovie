import * as THREE from "three";

import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import type { ICycleRow } from "./ICycleRow";

/**
 * List the matrices that carry the vertices of some meshes, in the order of the rows of a
 * baked cycle: one for each mesh, then one for each joint of each skin.
 *
 * The meshes have to be at rest, with their world matrices current. Meshes that hang on
 * one skeleton in the same way share its rows.
 *
 * @returns The rows, and for each mesh the row of its first joint, `null` for one without
 *   a skin.
 */
export function listCycleRows(meshes: readonly THREE.Mesh[]): {
  readonly rows: readonly ICycleRow[];
  readonly joints: readonly (number | null)[];
} {
  const rows: ICycleRow[] = meshes.map((mesh): ICycleRow => {
    const back: THREE.Matrix4 = mesh.matrixWorld.clone().invert();
    return {
      name: mesh.name,
      read: (out): THREE.Matrix4 => out.multiplyMatrices(mesh.matrixWorld, back),
    };
  });
  const bound: { readonly skeleton: THREE.Skeleton; readonly before: THREE.Matrix4; readonly first: number }[] = [];
  const joints: readonly (number | null)[] = meshes.map((
    mesh,
  ): number | null => {
    if (!isSkinnedMesh(mesh)) return null;
    const { skeleton }: THREE.SkinnedMesh = mesh;
    const attached: boolean = mesh.bindMode === THREE.AttachedBindMode;
    const before: THREE.Matrix4 = mesh.bindMatrix.clone().multiply(
      mesh.matrixWorld.clone().invert(),
    );
    const known: (typeof bound)[number] | undefined = attached
      ? bound.find((one): boolean => one.skeleton === skeleton && one.before.equals(before))
      : undefined;
    if (known !== undefined) return known.first;
    const first: number = rows.length;
    for (const [i, bone] of skeleton.bones.entries())
      rows.push({
        name: `${mesh.name}/${bone.name}`,
        read: (out): THREE.Matrix4 => {
          out.copy(bone.matrixWorld).multiply(skeleton.boneInverses[i]!).multiply(before);
          // An attached mesh cancels its own place, and a detached one does not.
          return attached
            ? out
            : out.premultiply(mesh.bindMatrixInverse).premultiply(mesh.matrixWorld);
        },
      });
    if (attached) bound.push({ skeleton, before, first });
    return first;
  });
  return { rows, joints };
}
