import type * as THREE from "three";

import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import { readVertexDeformations } from "../vertex-deformation/readVertexDeformations";

/**
 * Whether an overlay on `mesh` must be drawn in `mesh`'s local frame with its
 * own skeleton, instances or GPU vertex program instead of a plain static mesh.
 */
export function isGpuCarriedMesh(mesh: THREE.Mesh): boolean {
  return (
    isInstancedMesh(mesh) ||
    isSkinnedMesh(mesh) ||
    readVertexDeformations(mesh).some(
      (deformation): boolean => deformation.kind === "wind-bend",
    )
  );
}
