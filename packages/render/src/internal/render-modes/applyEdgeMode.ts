import * as THREE from "three";

import { AutoMovieRenderInspectionEffect } from "../../scene/inspection/AutoMovieRenderInspectionEffect";
import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import { collectSceneMeshes } from "../scene-assembly/collectSceneMeshes";
import { EDGE_SHELL_NAME } from "./EDGE_SHELL_NAME";
import type { IEdgeShell } from "./IEdgeShell";
import type { RenderModeMesh } from "./RenderModeMesh";
import { followEdgeShell } from "./followEdgeShell";
import { guardRenderModeRetirement } from "./guardRenderModeRetirement";
import { makeEdgeShellMaterial } from "./makeEdgeShellMaterial";
import { overrideRenderModeMaterials } from "./overrideRenderModeMaterials";
import { prepareGuideSlots } from "./prepareGuideSlots";
import { restoreRenderModeState } from "./restoreRenderModeState";
import { restoreSceneRenderModeOnce } from "./restoreSceneRenderModeOnce";

/**
 * Inverted-hull outline pass: each mesh gets a white back-face shell extruded
 * along its model-space normals and a black fill, over black background. The
 * exposed shell forms a contour without host post-processing; it is a
 * surface-dependent projection rather than a fixed pixel-width edge detector.
 *
 * Width is a finite nonnegative model-space extrusion; object scaling affects
 * its world-space thickness. Returned restore removes shells, disposes their
 * materials and restores original fill/background state. A clipping plane
 * assigned to the shell and fill materials cuts both, so a section of the scene
 * is a section of its outline.
 *
 * A shell is a shallow copy of its mesh, so it shares the geometry and the
 * skeleton and follows a skinned pose by itself. What the copy took by value
 * (and any detached geometry after `applyShape` or contact) is brought up to
 * date by the handle's `update()`: the geometry reference, the local
 * transform, the visibility flag, the morph target influences, an instanced
 * mesh's count and instance matrices, and the culling volumes a skinned or
 * instanced mesh carries. A mesh attached, detached or moved to another parent
 * after application is not followed.
 *
 * Active or failed scene retirement refuses before setup. Failed restore keeps
 * its shell/fill population and cause, while nested fill cleanup still runs.
 */
export function applyEdgeMode(
  scene: THREE.Scene,
  edgeWidth: number,
): IAutoMovieRenderModeHandle {
  guardRenderModeRetirement(scene);
  const background:
    | THREE.Color
    | THREE.Texture<unknown, THREE.TextureEventMap>
    | null = scene.background;
  const created: THREE.Material[] = [];
  const materialOf: ReturnType<typeof prepareGuideSlots<number>> = prepareGuideSlots(
    created,
    makeEdgeShellMaterial,
    true,
  );
  const fill: IAutoMovieRenderModeHandle = overrideRenderModeMaterials(
    scene,
    "outline",
    (): THREE.MeshBasicMaterial =>
      new THREE.MeshBasicMaterial({ color: 0x000000 }),
  );
  // Shells clone each mesh shallowly (same geometry, and a SkinnedMesh clone
  // shares its skeleton, so the shell follows a skinned pose) under the mesh's
  // own parent, grouped by name for a recognizable scene. The local transform
  // and the other values the clone copied are refreshed by `update` below.
  const shells: IEdgeShell[] = [];
  function restore(): void {
    restoreRenderModeState([
      ...shells.map(({ shell }: IEdgeShell): (() => void) => (): void => {
        shell.removeFromParent();
      }),
      ...created.map((material: THREE.Material): (() => void) => (): void => {
        material.dispose();
      }),
      fill.restore,
      (): void => {
        scene.background = background;
      },
    ]);
  }
  try {
    scene.background = new THREE.Color(0x000000);
    for (const mesh of collectSceneMeshes(scene)) {
      const shell: RenderModeMesh = mesh.clone(false);
      shell.name = EDGE_SHELL_NAME;
      // A shell of a morph region is drawn beside its part and is not the part.
      delete shell.userData.automovieMorphRegion;
      shell.material = materialOf(mesh, edgeWidth);
      shells.push({ mesh, shell });
      mesh.parent!.add(shell);
    }
  } catch (error) {
    guardRenderModeRetirement(scene, { run: restore, primary: { error } });
    throw error;
  }
  return {
    mode: "outline",
    effects:
      AutoMovieRenderInspectionEffect.MATERIAL |
      AutoMovieRenderInspectionEffect.ADDED,
    semantic: null,
    update: (): void => {
      for (const { mesh, shell } of shells) followEdgeShell(mesh, shell);
    },
    restore: restoreSceneRenderModeOnce((): void =>
      guardRenderModeRetirement(scene, { run: restore }),
    ),
  };
}
