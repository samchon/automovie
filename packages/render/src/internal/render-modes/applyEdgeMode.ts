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
import { EDGE_SHELL_NAME } from "./EDGE_SHELL_NAME";
import type { IEdgeShell } from "./IEdgeShell";
import type { RenderModeMesh } from "./RenderModeMesh";
import { followEdgeShell } from "./followEdgeShell";
import { guardRenderModeRetirement } from "./guardRenderModeRetirement";
import { makeEdgeShellMaterial } from "./makeEdgeShellMaterial";
import { overrideRenderModeMaterials } from "./overrideRenderModeMaterials";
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
  scene.background = new THREE.Color(0x000000);
  // Share one shell material per (skinning mode, cycle) pair.
  const shellMaterials: Map<
    string,
    Map<IAutoMovieRenderFormationCycle | null, THREE.ShaderMaterial>
  > = new Map();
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
  for (const mesh of collectSceneMeshes(scene)) {
    const cycle: IAutoMovieRenderFormationCycle | null =
      readBoundFormationCycle(mesh);
    const dual: boolean = readDualQuaternionSkinning(mesh);
    const eight: boolean = readEightSlotSkinning(mesh);
    const sparse: boolean = readSparseMorphMesh(mesh);
    const modeKey: string = `${dual}:${eight}:${sparse}`;
    let cache:
      | Map<IAutoMovieRenderFormationCycle | null, THREE.ShaderMaterial>
      | undefined = shellMaterials.get(modeKey);
    if (cache === undefined) {
      cache = new Map();
      shellMaterials.set(modeKey, cache);
    }
    let shellMaterial: THREE.ShaderMaterial | undefined = cache.get(cycle);
    if (shellMaterial === undefined) {
      shellMaterial = makeEdgeShellMaterial(edgeWidth);
      if (cycle !== null)
        applyFormationCycleMaterial(
          shellMaterial,
          cycle,
        );
      if (eight) applyEightSlotSkinning(shellMaterial, dual);
      else if (dual) applyDualQuaternionSkinning(shellMaterial);
      if (sparse) applySparseMorphMaterial(shellMaterial);
      cache.set(cycle, shellMaterial);
    }
    const shell: RenderModeMesh = mesh.clone(false);
    shell.name = EDGE_SHELL_NAME;
    shell.material = shellMaterial;
    mesh.parent!.add(shell);
    shells.push({ mesh, shell });
  }
  return {
    mode: "outline",
    semantic: null,
    update: (): void => {
      for (const { mesh, shell } of shells) followEdgeShell(mesh, shell);
    },
    restore: restoreSceneRenderModeOnce((): void => {
      guardRenderModeRetirement(scene, {
        run: (): void => {
          restoreRenderModeState([
            ...shells.map(
              ({ shell }: IEdgeShell): (() => void) =>
                (): void => {
                  shell.parent!.remove(shell);
                },
            ),
            ...Array.from(
              shellMaterials.values(),
              (byCycle: Map<IAutoMovieRenderFormationCycle | null, THREE.ShaderMaterial>): (() => void)[] =>
                Array.from(
                  byCycle.values(),
                  (material: THREE.ShaderMaterial): (() => void) =>
                    (): void => {
                      material.dispose();
                    },
                ),
            ).flat(),
            fill.restore,
            (): void => {
              scene.background = background;
            },
          ]);
        },
      });
    }),
  };
}
