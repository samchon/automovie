import * as THREE from "three";

import type { IAutoMovieRenderFormationCycle } from "../../scene/formation/IAutoMovieRenderFormationCycle";
import { applyFormationCycleMaterial } from "../formation-instancing/applyFormationCycleMaterial";
import { readBoundFormationCycle } from "../formation-instancing/readBoundFormationCycle";
import type { ILeafFlutter } from "../leaf-flutter/ILeafFlutter";
import { applyLeafFlutterMaterial } from "../leaf-flutter/applyLeafFlutterMaterial";
import { readBoundLeafFlutter } from "../leaf-flutter/readBoundLeafFlutter";
import { applyGuideCoverage } from "../material-textures/applyGuideCoverage";
import { applyDualQuaternionSkinning } from "../skeletal-pose/applyDualQuaternionSkinning";
import { applyEightSlotSkinning } from "../skeletal-pose/applyEightSlotSkinning";
import { applySparseMorphMaterial } from "../skeletal-pose/applySparseMorphMaterial";
import { readDualQuaternionSkinning } from "../skeletal-pose/readDualQuaternionSkinning";
import { readEightSlotSkinning } from "../skeletal-pose/readEightSlotSkinning";
import { readSparseMorphMesh } from "../skeletal-pose/readSparseMorphMesh";

/**
 * Share flat palette or shell slots within one pass. Opaque slots share by
 * colour, deformation, visibility and side. Cutouts also depend on the exact
 * borrowed source binding. Register ownership before installing any patches.
 */
export function prepareGuideSlots<Color extends string | number>(
  created: THREE.Material[],
  make: (color: Color) => THREE.Material,
  shell: boolean = false,
): (mesh: THREE.Mesh, color: Color) => THREE.Material | THREE.Material[] {
  const materials: Map<
    string,
    Map<
      IAutoMovieRenderFormationCycle | null,
      Map<ILeafFlutter | null, THREE.Material>
    >
  > = new Map();
  return (
    mesh: THREE.Mesh,
    color: Color,
  ): THREE.Material | THREE.Material[] => {
    const cycle: IAutoMovieRenderFormationCycle | null = readBoundFormationCycle(
      mesh,
    );
    const dual: boolean = readDualQuaternionSkinning(mesh);
    const eight: boolean = readEightSlotSkinning(mesh);
    const sparse: boolean = readSparseMorphMesh(mesh);
    const leaves: ILeafFlutter | null = readBoundLeafFlutter(mesh);
    function slot(source: THREE.Material): THREE.Material {
      const coverage: string = source.alphaTest > 0
        ? String(source.id)
        : `${source.side}:${source.visible}`;
      const key: string = `${dual}:${eight}:${sparse}:${color}:${coverage}`;
      let byCycle:
        | Map<
            IAutoMovieRenderFormationCycle | null,
            Map<ILeafFlutter | null, THREE.Material>
          >
        | undefined = materials.get(key);
      if (byCycle === undefined) {
        byCycle = new Map();
        materials.set(key, byCycle);
      }
      let byLeaves: Map<ILeafFlutter | null, THREE.Material> | undefined =
        byCycle.get(cycle);
      if (byLeaves === undefined) {
        byLeaves = new Map();
        byCycle.set(cycle, byLeaves);
      }
      const cached: THREE.Material | undefined = byLeaves.get(leaves);
      if (cached !== undefined) return cached;
      const material: THREE.Material = make(color);
      created.push(material);
      applyGuideCoverage(source, material, shell);
      if (cycle !== null) applyFormationCycleMaterial(material, cycle);
      if (leaves !== null) applyLeafFlutterMaterial(material, leaves);
      if (eight) applyEightSlotSkinning(material, dual);
      else if (dual) applyDualQuaternionSkinning(material);
      if (sparse) applySparseMorphMaterial(material);
      byLeaves.set(leaves, material);
      return material;
    }
    return Array.isArray(mesh.material)
      ? mesh.material.map(slot)
      : slot(mesh.material);
  };
}
