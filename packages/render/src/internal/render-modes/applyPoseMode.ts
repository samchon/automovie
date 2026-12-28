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
  // Pack every bone link into one dynamic LineSegments draw call (omitted when empty).
  const linkEnds: readonly IBoneLink["ends"][] = listBoneEnds(scene);
  let skeletonLines: THREE.LineSegments | null = null;
  let skeletonPosition: THREE.BufferAttribute | null = null;
  let skeletonArray: Float32Array | null = null;
  if (linkEnds.length > 0) {
    skeletonArray = new Float32Array(linkEnds.length * 6);
    skeletonPosition = new THREE.BufferAttribute(skeletonArray, 3).setUsage(
      THREE.DynamicDrawUsage,
    );
    const attr: THREE.BufferAttribute = skeletonPosition;
    attr.onUpload((): void => {
      attr.clearUpdateRanges();
    });
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", skeletonPosition);
    geometry.setDrawRange(0, 0);
    skeletonLines = new THREE.LineSegments(geometry, material);
    skeletonLines.frustumCulled = false;
    overlay.add(skeletonLines);
  }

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
    if (
      skeletonLines !== null &&
      skeletonPosition !== null &&
      skeletonArray !== null
    ) {
      let vertex: number = 0;
      for (const ends of linkEnds) {
        const now: ReturnType<IBoneLink["ends"]> = ends();
        if (now === null) continue;
        const [a, b] = now;
        const out: number = vertex * 3;
        skeletonArray[out] = a.x;
        skeletonArray[out + 1] = a.y;
        skeletonArray[out + 2] = a.z;
        skeletonArray[out + 3] = b.x;
        skeletonArray[out + 4] = b.y;
        skeletonArray[out + 5] = b.z;
        vertex += 2;
      }
      skeletonLines.geometry.setDrawRange(0, vertex);
      skeletonLines.visible = vertex > 0;
      if (vertex > 0) {
        skeletonPosition.clearUpdateRanges();
        skeletonPosition.addUpdateRange(0, vertex * 3);
        skeletonPosition.needsUpdate = true;
      }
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
