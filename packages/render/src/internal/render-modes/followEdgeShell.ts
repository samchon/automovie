import * as THREE from "three";

import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import type { RenderModeMesh } from "./RenderModeMesh";

/**
 * Bring a shell to its mesh as the mesh stands now, by syncing the current
 * geometry (in case `applyShape` or contact detached it from the prepared
 * template) and rewriting every value the shallow clone took by value: the
 * local transform, the visibility flag, the morph target influences, an
 * instanced mesh's count and instance matrices, and the culling volumes a
 * skinned or instanced mesh carries on itself, which a plain mesh does not
 * have.
 */
export function followEdgeShell(
  mesh: RenderModeMesh,
  shell: RenderModeMesh,
): void {
  if (shell.geometry !== mesh.geometry) shell.geometry = mesh.geometry;
  shell.position.copy(mesh.position);
  shell.quaternion.copy(mesh.quaternion);
  shell.scale.copy(mesh.scale);
  shell.matrix.copy(mesh.matrix);
  shell.matrixAutoUpdate = mesh.matrixAutoUpdate;
  shell.matrixWorldNeedsUpdate = true;
  shell.visible = mesh.visible;

  const influences: number[] | undefined = mesh.morphTargetInfluences;
  if (influences !== undefined) {
    const copied: number[] = (shell.morphTargetInfluences ??= []);
    copied.length = influences.length;
    for (let i: number = 0; i < influences.length; i++)
      copied[i] = influences[i]!;
  }

  if (isInstancedMesh(mesh) && isInstancedMesh(shell)) {
    shell.count = mesh.count;
    if (shell.instanceMatrix.array.length === mesh.instanceMatrix.array.length)
      shell.instanceMatrix.array.set(mesh.instanceMatrix.array);
    else
      shell.instanceMatrix = new THREE.InstancedBufferAttribute(
        new Float32Array(0),
        16,
      ).copy(mesh.instanceMatrix);
    shell.instanceMatrix.needsUpdate = true;
    shell.boundingSphere = mesh.boundingSphere?.clone() ?? null;
    shell.boundingBox = mesh.boundingBox?.clone() ?? null;
  } else if (isSkinnedMesh(mesh) && isSkinnedMesh(shell)) {
    shell.boundingSphere = mesh.boundingSphere?.clone() ?? null;
    shell.boundingBox = mesh.boundingBox?.clone() ?? null;
  }
}
