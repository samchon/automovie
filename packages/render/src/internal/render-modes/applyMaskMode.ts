import * as THREE from "three";

import { AutoMovieRenderInspectionEffect } from "../../scene/inspection/AutoMovieRenderInspectionEffect";
import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import { collectSceneMeshes } from "../scene-assembly/collectSceneMeshes";
import { readSceneMaskColors } from "../semantic-mask/readSceneMaskColors";
import type { IMaterialSwap } from "./IMaterialSwap";
import { guardRenderModeRetirement } from "./guardRenderModeRetirement";
import { keepGuideMaterials } from "./keepGuideMaterials";
import { prepareGuideSlots } from "./prepareGuideSlots";
import { restoreRenderModeState } from "./restoreRenderModeState";
import { restoreSceneRenderModeOnce } from "./restoreSceneRenderModeOnce";

/**
 * Per-top-level-node flat colors on a black background.
 *
 * The colour of a child follows from its declared node or name, so another
 * object or another order leaves it alone. Children of one name are told apart
 * by their order among themselves. A semantic-palette host uses
 * applySemanticMaskMode.
 * Returned restore returns original materials/background and keeps the overrides
 * for the next mask of the scene.
 * Active or failed scene retirement refuses before setup; failed restore keeps
 * its original-material snapshots, owned overrides and cause reachable.
 */
export function applyMaskMode(scene: THREE.Scene): IAutoMovieRenderModeHandle {
  guardRenderModeRetirement(scene);
  const background:
    | THREE.Color
    | THREE.Texture<unknown, THREE.TextureEventMap>
    | null = scene.background;
  scene.background = new THREE.Color(0x000000);
  const originals: IMaterialSwap[] = [];
  const created: THREE.Material[] = [];
  const { addresses, colors } = readSceneMaskColors(scene);
  const materialOf: ReturnType<typeof prepareGuideSlots<string>> = prepareGuideSlots(
    created,
    (address: string): THREE.MeshBasicMaterial =>
      new THREE.MeshBasicMaterial({ color: colors.get(address)! }),
  );
  function restore(retire: readonly (() => void)[]): void {
    restoreRenderModeState([
      ...originals.map(
        ({ mesh, material }: IMaterialSwap): (() => void) =>
          (): void => {
            mesh.material = material;
          },
      ),
      ...retire,
      (): void => {
        scene.background = background;
      },
    ]);
  }
  try {
    scene.children.forEach((child: THREE.Object3D, index: number): void => {
      for (const mesh of collectSceneMeshes(child)) {
        originals.push({ mesh, material: mesh.material });
        mesh.material = materialOf(mesh, addresses[index]!);
      }
    });
  } catch (error) {
    guardRenderModeRetirement(scene, {
      run: (): void =>
        restore(
          created.map(
            (material: THREE.Material): (() => void) => (): void =>
              material.dispose(),
          ),
        ),
      primary: { error },
    });
    throw error;
  }
  return {
    mode: "mask",
    effects: AutoMovieRenderInspectionEffect.MATERIAL,
    semantic: null,
    restore: restoreSceneRenderModeOnce((): void =>
      guardRenderModeRetirement(scene, {
        run: (): void =>
          restore(keepGuideMaterials(scene, "mask", originals, created)),
      }),
    ),
  };
}
