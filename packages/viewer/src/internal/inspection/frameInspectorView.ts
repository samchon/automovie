import {
  AutoMovieRenderInspectionCamera,
  AutoMovieRenderInspectionPath,
  type IAutoMovieRenderViewerSubjectBounds,
} from "@automovie/render";
import * as THREE from "three";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorLive } from "./IInspectorLive";
import { UNDRAWN_INSPECTOR_VIEW } from "./UNDRAWN_INSPECTOR_VIEW";

/**
 * Write the fixed view that frames what the inspection leaves drawn, from the
 * direction of the last picture.
 *
 * A selection that is one point takes the size of the nearest owner above it
 * that has one, then of the whole scene.
 */
export function frameInspectorView(
  now: Pick<IInspectorLive, "viewed" | "instance" | "inspection"> | undefined,
): IAutoMovieViewerInspectorScene.IViewResult {
  if (now?.viewed === undefined) return UNDRAWN_INSPECTOR_VIEW;
  const { instance, inspection }: typeof now = now;
  const bounds: IBounds | null = inspection.bounds();
  if (bounds === null)
    return {
      success: false,
      reason: "Nothing selected is drawn, so there is nothing to frame.",
    };
  const point: boolean =
    bounds.min.x === bounds.max.x &&
    bounds.min.y === bounds.max.y &&
    bounds.min.z === bounds.max.z;
  const view: string | null = AutoMovieRenderInspectionCamera.frame({
    record: now.viewed,
    bounds,
    sizes: point
      ? [...ownersOf(inspection), ...wholeOf(instance.scene)]
      : [],
    width: instance.width,
    height: instance.height,
    delivery: instance.camera,
  });
  return view === null
    ? {
        success: false,
        reason: "The camera already stands at the selected point.",
      }
    : { success: true, view };
}

/** The boxes of what is drawn at and beneath each owner, nearest first. */
function ownersOf(inspection: IInspectorLive["inspection"]): IBounds[] {
  const owners: Set<string> = new Set();
  let paths: string[] = inspection.selected;
  while (paths.length !== 0) {
    paths = paths.flatMap((path: string): string[] => {
      const cut: number = path.lastIndexOf("/");
      return cut === -1 ? [] : [path.slice(0, cut)];
    });
    for (const path of paths) owners.add(path);
  }
  return [...owners].flatMap((path: string): IBounds[] => {
    try {
      const box: IBounds | null = inspection.bounds({
        type: "pattern",
        pattern: AutoMovieRenderInspectionPath.select(path, true),
      });
      return box === null ? [] : [box];
    } catch {
      // An owner with nothing drawn has no size to give.
      return [];
    }
  });
}

/** The box of a scene's objects, drawn or not. */
function wholeOf(scene: THREE.Object3D): IBounds[] {
  const box: THREE.Box3 = new THREE.Box3().setFromObject(scene);
  return box.isEmpty() ? [] : [box];
}

type IBounds = IAutoMovieRenderViewerSubjectBounds;
