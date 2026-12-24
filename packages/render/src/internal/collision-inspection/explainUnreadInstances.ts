import type * as THREE from "three";

import { explainUnreadMesh } from "../displayed-geometry/explainUnreadMesh";
import { isFormationCycleMaterial } from "../formation-instancing/isFormationCycleMaterial";
import { readMaterialShaderPatches } from "../material-textures/readMaterialShaderPatches";
import { hasGeometryMorphTargets } from "../scene-assembly/hasGeometryMorphTargets";

/**
 * Why the copies of a mesh are not drawn where the CPU places them, or undefined
 * when they are.
 *
 * @param cyclic Whether the mesh marches by a formation cycle, the one bound
 *   deformation this check follows.
 */
export function explainUnreadInstances(
  mesh: THREE.InstancedMesh,
  cyclic: boolean,
): string | undefined {
  if (hasGeometryMorphTargets(mesh.geometry)) return "instanced-morph-targets";
  const reason: string | undefined = explainUnreadMesh(mesh, cyclic ? 1 : 0);
  if (reason !== undefined) return reason;
  // A cycle moves the copies only through the materials that carry it.
  return [mesh.material]
    .flat()
    .every(
      (material: THREE.Material): boolean =>
        isFormationCycleMaterial(readMaterialShaderPatches(material)) === cyclic,
    )
    ? undefined
    : "formation-cycle-mismatch";
}
