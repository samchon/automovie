import type { AutoMovieGuidePass } from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderInspectionEffect } from "../../scene/inspection/AutoMovieRenderInspectionEffect";
import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import { applyGuideCoverage } from "../material-textures/applyGuideCoverage";
import { collectSceneMeshes } from "../scene-assembly/collectSceneMeshes";
import type { IVertexDeformation } from "../vertex-deformation/IVertexDeformation";
import { installVertexDeformations } from "../vertex-deformation/installVertexDeformations";
import { readVertexDeformations } from "../vertex-deformation/readVertexDeformations";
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
 * Every override installs the mesh's bound vertex deformations: a guide pass
 * that kept the rest pose while the beauty pass moved would describe a film
 * nobody is going to see.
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
      const deformations: readonly IVertexDeformation[] =
        readVertexDeformations(mesh);
      function slot(source: THREE.Material): THREE.Material {
        const material: THREE.Material = make(source);
        overrides.add(material);
        if (mode !== "beauty" && mode !== "albedo")
          applyGuideCoverage(source, material);
        installVertexDeformations(material, deformations);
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
    effects: AutoMovieRenderInspectionEffect.MATERIAL,
    semantic: null,
    restore: restoreSceneRenderModeOnce((): void =>
      guardRenderModeRetirement(scene, { run: restore }),
    ),
  };
}
