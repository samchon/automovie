import * as THREE from "three";

import { AutoMovieRenderInspectionEffect } from "../../scene/inspection/AutoMovieRenderInspectionEffect";
import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import { collectSceneMeshes } from "../scene-assembly/collectSceneMeshes";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import { isLine } from "../three-kinds/isLine";
import type { IBoneLink } from "./IBoneLink";
import type { IHiddenMesh } from "./IHiddenMesh";
import { POSE_HIDDEN_MESHES } from "./POSE_HIDDEN_MESHES";
import { POSE_OVERLAY_NAME } from "./POSE_OVERLAY_NAME";
import type { RenderModeMesh } from "./RenderModeMesh";
import { guardRenderModeRetirement } from "./guardRenderModeRetirement";
import { listBoneEnds } from "./listBoneEnds";
import { listCrowdBoneBatches } from "./listCrowdBoneBatches";
import { restoreRenderModeState } from "./restoreRenderModeState";
import { restoreSceneRenderModeOnce } from "./restoreSceneRenderModeOnce";

/**
 * Hide meshes over black; with `segments` draw a line from every joint to the
 * next, without them leave the skeleton to what draws the applied scene.
 *
 * Segments are written in world metres from the rigs, bones and baked crowd
 * clips of the scene at application, and again by the handle's `update()`, so
 * an override kept across frames follows the pose. The links are the ones the
 * scene holds at application: a bone attached or detached afterwards is not
 * followed. A crowd clip with no bone hierarchy is named in the pass report.
 * Returned restore retires line geometry/material and restores exact prior mesh
 * visibility. Active or failed scene retirement refuses before setup; failed
 * restore keeps its overlay resources, prior visibility and original cause
 * reachable.
 */
export function applyPoseMode(
  scene: THREE.Scene,
  segments: boolean,
): IAutoMovieRenderModeHandle {
  guardRenderModeRetirement(scene);
  const background:
    | THREE.Color
    | THREE.Texture<unknown, THREE.TextureEventMap>
    | null = scene.background;
  scene.background = new THREE.Color(0x000000);
  const hidden: IHiddenMesh[] = collectSceneMeshes(scene).map(
    (mesh: RenderModeMesh): IHiddenMesh => {
      const visible: boolean = mesh.visible;
      mesh.visible = false;
      return { mesh, visible };
    },
  );

  POSE_HIDDEN_MESHES.set(scene, hidden);

  if (!segments)
    return {
      mode: "pose",
      effects:
        AutoMovieRenderInspectionEffect.MATERIAL |
        AutoMovieRenderInspectionEffect.VISIBILITY,
      semantic: null,
      restore: restoreSceneRenderModeOnce((): void => {
        guardRenderModeRetirement(scene, {
          run: (): void => {
            restoreRenderModeState([
              (): void => {
                POSE_HIDDEN_MESHES.delete(scene);
              },
              ...hidden.map(
                ({ mesh, visible }: IHiddenMesh): (() => void) =>
                  (): void => {
                    mesh.visible = visible;
                  },
              ),
              (): void => {
                scene.background = background;
              },
            ]);
          },
        });
      }),
    };

  const overlay: THREE.Group<THREE.Object3DEventMap> = new THREE.Group();
  overlay.name = POSE_OVERLAY_NAME;
  const material: THREE.LineBasicMaterial = new THREE.LineBasicMaterial({
    color: 0xffffff,
  });
  // One two-point segment for each bone, remembered with what tells its two ends.
  const links: IBoneLink[] = listBoneEnds(scene).map((ends): IBoneLink => {
    const position: THREE.BufferAttribute = new THREE.BufferAttribute(
      new Float32Array(6),
      3,
    );
    const line: THREE.Line = new THREE.Line(
      new THREE.BufferGeometry().setAttribute("position", position),
      material,
    );
    overlay.add(line);
    return { ends, line, position };
  });

  const priorVisibility: Map<THREE.Object3D, boolean> = new Map(
    hidden.map(({ mesh, visible }: IHiddenMesh): [THREE.Object3D, boolean] => [
      mesh,
      visible,
    ]),
  );
  const crowdBatches: ReturnType<typeof listCrowdBoneBatches> =
    listCrowdBoneBatches(scene, material, priorVisibility);
  for (const { lines } of crowdBatches) overlay.add(lines);

  // Write every segment from where its joints stand now.
  function place(): void {
    updateWorldPlacement(scene, true);
    for (const { ends, line, position } of links) {
      const now: ReturnType<IBoneLink["ends"]> = ends();
      line.visible = now !== null;
      if (now === null) continue;
      now.forEach(
        (end, i): void => void position.setXYZ(i, end.x, end.y, end.z),
      );
      position.needsUpdate = true;
      // The renderer culls a line by this sphere, so it moves with the segment.
      line.geometry.computeBoundingSphere();
    }
    for (const { update } of crowdBatches) update();
  }
  place();
  scene.add(overlay);

  return {
    mode: "pose",
    effects:
      AutoMovieRenderInspectionEffect.MATERIAL |
      AutoMovieRenderInspectionEffect.VISIBILITY |
      AutoMovieRenderInspectionEffect.ADDED,
    semantic: null,
    update: place,
    restore: restoreSceneRenderModeOnce((): void => {
      guardRenderModeRetirement(scene, {
        run: (): void => {
          restoreRenderModeState([
            (): void => {
              POSE_HIDDEN_MESHES.delete(scene);
            },
            (): void => {
              scene.remove(overlay);
            },
            ...overlay.children.map(
              (child: THREE.Object3D): (() => void) =>
                (): void => {
                  if (isLine(child)) child.geometry.dispose();
                },
            ),
            (): void => {
              material.dispose();
            },
            ...hidden.map(
              ({ mesh, visible }: IHiddenMesh): (() => void) =>
                (): void => {
                  mesh.visible = visible;
                },
            ),
            (): void => {
              scene.background = background;
            },
          ]);
        },
      });
    }),
  };
}
