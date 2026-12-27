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
import { keepGuideMaterials } from "./keepGuideMaterials";
import { restoreRenderModeState } from "./restoreRenderModeState";
import { restoreSceneRenderModeOnce } from "./restoreSceneRenderModeOnce";

/**
 * Swap every mesh material for `make`'s, and put the originals back on restore.
 * The replacements stay with `keepGuideMaterials`, so the next picture of the
 * pass compiles no program again.
 *
 * Each slot owns a replacement before coverage or deformation is installed.
 * Preserve the original material grouping so Three keeps its draw ranges.
 *
 * `coverage` false leaves the original's cut-outs and sidedness off the
 * replacement, for a pass whose material decides them itself. Otherwise the
 * replacement covers what the original covers.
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
  mode: string,
  make: (original: THREE.Material) => THREE.Material,
  { keep, coverage = true }: IOverrideOptions = {},
): IAutoMovieRenderModeHandle {
  guardRenderModeRetirement(scene);
  const swaps: IMaterialSwap[] = [];
  const overrides: Set<THREE.Material> = new Set();
  function restore(retire: readonly (() => void)[]): void {
    restoreRenderModeState([
      ...swaps.map(
        ({ mesh, material }: IMaterialSwap): (() => void) =>
          (): void => {
            mesh.material = material;
          },
      ),
      ...retire,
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
        if (coverage) applyGuideCoverage(source, material);
        installVertexDeformations(material, deformations);
        return material;
      }
      mesh.material =
        Array.isArray(original) ? original.map(slot) : slot(original);
    }
  } catch (error) {
    guardRenderModeRetirement(scene, {
      run: (): void =>
        restore(
          [...overrides].map(
            (override: THREE.Material): (() => void) => (): void =>
              override.dispose(),
          ),
        ),
      primary: { error },
    });
    throw error;
  }
  return {
    mode,
    effects: AutoMovieRenderInspectionEffect.MATERIAL,
    semantic: null,
    restore: restoreSceneRenderModeOnce((): void =>
      guardRenderModeRetirement(scene, {
        run: (): void =>
          restore(keepGuideMaterials(scene, mode, swaps, overrides)),
      }),
    ),
  };
}

interface IOverrideOptions {
  /** The meshes that keep their own materials; none when absent. */
  readonly keep?: (mesh: THREE.Mesh) => boolean;

  /** Whether a replacement covers what the original covers; true when absent. */
  readonly coverage?: boolean;
}
