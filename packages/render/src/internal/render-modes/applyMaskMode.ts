import * as THREE from "three";

import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import { collectSceneMeshes } from "../scene-assembly/collectSceneMeshes";
import { colorForSemanticMaskIndex } from "../semantic-mask/colorForSemanticMaskIndex";
import type { IMaterialSwap } from "./IMaterialSwap";
import { guardRenderModeRetirement } from "./guardRenderModeRetirement";
import { prepareGuideSlots } from "./prepareGuideSlots";
import { restoreRenderModeState } from "./restoreRenderModeState";
import { restoreSceneRenderModeOnce } from "./restoreSceneRenderModeOnce";

/**
 * Per-top-level-node flat colors on a black background.
 *
 * This index palette records top-level child position, so inserting a child
 * changes later identities. A semantic-palette host uses applySemanticMaskMode.
 * Returned restore returns original materials/background and retires overrides.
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
  const materialOf: ReturnType<typeof prepareGuideSlots<number>> = prepareGuideSlots(
    created,
    (index: number): THREE.MeshBasicMaterial =>
      new THREE.MeshBasicMaterial({ color: colorForSemanticMaskIndex(index) }),
  );
  function restore(): void {
    restoreRenderModeState([
      ...originals.map(
        ({ mesh, material }: IMaterialSwap): (() => void) =>
          (): void => {
            mesh.material = material;
          },
      ),
      ...created.map((material: THREE.Material): (() => void) => (): void => {
        material.dispose();
      }),
      (): void => {
        scene.background = background;
      },
    ]);
  }
  try {
    scene.children.forEach((child: THREE.Object3D, index: number): void => {
      for (const mesh of collectSceneMeshes(child)) {
        originals.push({ mesh, material: mesh.material });
        mesh.material = materialOf(mesh, index);
      }
    });
  } catch (error) {
    guardRenderModeRetirement(scene, { run: restore, primary: { error } });
    throw error;
  }
  return {
    mode: "mask",
    semantic: null,
    restore: restoreSceneRenderModeOnce((): void =>
      guardRenderModeRetirement(scene, { run: restore }),
    ),
  };
}
