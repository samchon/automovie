import type { AutoMovieGuidePass } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderFormationCycle } from "../../scene/formation/IAutoMovieRenderFormationCycle";
import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import { applyFormationCycleMaterial } from "../formation-instancing/applyFormationCycleMaterial";
import { readBoundFormationCycle } from "../formation-instancing/readBoundFormationCycle";
import type { ILeafFlutter } from "../leaf-flutter/ILeafFlutter";
import { applyLeafFlutterMaterial } from "../leaf-flutter/applyLeafFlutterMaterial";
import { readBoundLeafFlutter } from "../leaf-flutter/readBoundLeafFlutter";
import { applyGuideCoverage } from "../material-textures/applyGuideCoverage";
import { collectSceneMeshes } from "../scene-assembly/collectSceneMeshes";
import { applyDualQuaternionSkinning } from "../skeletal-pose/applyDualQuaternionSkinning";
import { applyEightSlotSkinning } from "../skeletal-pose/applyEightSlotSkinning";
import { applySparseMorphMaterial } from "../skeletal-pose/applySparseMorphMaterial";
import { readDualQuaternionSkinning } from "../skeletal-pose/readDualQuaternionSkinning";
import { readEightSlotSkinning } from "../skeletal-pose/readEightSlotSkinning";
import { readSparseMorphMesh } from "../skeletal-pose/readSparseMorphMesh";
import type { IMaterialSwap } from "./IMaterialSwap";
import { guardRenderModeRetirement } from "./guardRenderModeRetirement";
import { restoreRenderModeState } from "./restoreRenderModeState";
import { restoreSceneRenderModeOnce } from "./restoreSceneRenderModeOnce";

/**
 * Swap every mesh material for `make`'s, restoring the originals and disposing
 * the created overrides.
 *
 * Each slot owns a replacement before coverage or deformation is installed.
 * Preserve the original material grouping so Three keeps its draw ranges.
 * Inspection shades own their sidedness and albedo has its own colour policy.
 *
 * A formation's animated instance meshes carry their cycle on themselves, and
 * the override inherits it: a guide pass that kept the rest pose while the
 * beauty pass marched would describe a film nobody is going to see. A
 * dual-quaternion skin's override takes the same skinning patch for the same
 * reason, and leaves turning in the wind take their turn.
 *
 * `keep`, when given, names meshes the pass draws with their own materials,
 * such as the surface graphics the `graphics` pass shows as beauty draws them;
 * they are neither swapped nor restored.
 */
export function overrideRenderModeMaterials(
  scene: THREE.Scene,
  mode: AutoMovieGuidePass,
  make: (original: THREE.Material) => THREE.Material,
  keep?: (mesh: THREE.Mesh) => boolean,
): IAutoMovieRenderModeHandle {
  guardRenderModeRetirement(scene);
  const swaps: IMaterialSwap[] = [];
  const overrides: Set<THREE.Material> = new Set();
  function restore(): void {
    restoreRenderModeState([
      ...swaps.map(
        ({ mesh, material }: IMaterialSwap): (() => void) =>
          (): void => {
            mesh.material = material;
          },
      ),
      ...[...overrides].map(
        (override: THREE.Material): (() => void) =>
          (): void => {
            override.dispose();
          },
      ),
    ]);
  }
  try {
    for (const mesh of collectSceneMeshes(scene)) {
      if (keep?.(mesh) === true) continue;
      const original: THREE.Material | THREE.Material[] = mesh.material;
      swaps.push({ mesh, material: original });
      const cycle: IAutoMovieRenderFormationCycle | null =
        readBoundFormationCycle(mesh);
      const dual: boolean = readDualQuaternionSkinning(mesh);
      const eight: boolean = readEightSlotSkinning(mesh);
      const sparse: boolean = readSparseMorphMesh(mesh);
      const leaves: ILeafFlutter | null = readBoundLeafFlutter(mesh);
      function slot(source: THREE.Material): THREE.Material {
        const material: THREE.Material = make(source);
        overrides.add(material);
        if (mode !== "beauty" && mode !== "albedo")
          applyGuideCoverage(source, material);
        if (cycle !== null) applyFormationCycleMaterial(material, cycle);
        if (leaves !== null) applyLeafFlutterMaterial(material, leaves);
        if (eight) applyEightSlotSkinning(material, dual);
        else if (dual) applyDualQuaternionSkinning(material);
        if (sparse) applySparseMorphMaterial(material);
        return material;
      }
      mesh.material =
        Array.isArray(original) ? original.map(slot) : slot(original);
    }
  } catch (error) {
    guardRenderModeRetirement(scene, {
      run: restore,
      primary: { error },
    });
    throw error;
  }
  return {
    mode,
    semantic: null,
    restore: restoreSceneRenderModeOnce((): void =>
      guardRenderModeRetirement(scene, { run: restore }),
    ),
  };
}
