import type { AutoMovieGuidePass } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderFormationCycle } from "../../scene/formation/IAutoMovieRenderFormationCycle";
import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import { applyFormationCycleMaterial } from "../formation-instancing/applyFormationCycleMaterial";
import { readBoundFormationCycle } from "../formation-instancing/readBoundFormationCycle";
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
 * `make` is called once per mesh with the material it replaces, so a pass that
 * reads the original, such as `albedo` reading its base colour, can build from
 * it; a pass that draws every mesh alike ignores the argument. It returns one
 * material, or one per slot of a material group. Every material it returns is
 * owned by the pass and disposed on restore.
 *
 * A formation's animated instance meshes carry their cycle on themselves, and
 * the override inherits it: a guide pass that kept the rest pose while the
 * beauty pass marched would describe a film nobody is going to see. A
 * dual-quaternion skin's override takes the same skinning patch for the same
 * reason.
 *
 * `keep`, when given, names meshes the pass draws with their own materials,
 * such as the surface graphics the `graphics` pass shows as beauty draws them;
 * they are neither swapped nor restored.
 */
export function overrideRenderModeMaterials(
  scene: THREE.Scene,
  mode: AutoMovieGuidePass,
  make: (
    original: THREE.Material | THREE.Material[],
  ) => THREE.Material | THREE.Material[],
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
      const override: THREE.Material | THREE.Material[] = make(original);
      const made: THREE.Material[] = [override].flat();

      // Every made material is owned before any patch can throw.
      for (const material of made) overrides.add(material);
      swaps.push({ mesh, material: original });
      const cycle: IAutoMovieRenderFormationCycle | null =
        readBoundFormationCycle(mesh);
      const dual: boolean = readDualQuaternionSkinning(mesh);
      const eight: boolean = readEightSlotSkinning(mesh);
      const sparse: boolean = readSparseMorphMesh(mesh);
      for (const material of made) {
        if (cycle !== null)
          applyFormationCycleMaterial(
            material,
            cycle,
          );
        if (eight) applyEightSlotSkinning(material, dual);
        else if (dual) applyDualQuaternionSkinning(material);
        if (sparse) applySparseMorphMaterial(material);
      }
      mesh.material = override;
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
