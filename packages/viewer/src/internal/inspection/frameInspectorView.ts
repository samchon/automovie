import type { IAutoMovieInspectionCamera } from "@automovie/interface";
import {
  AutoMovieRenderInspectionCamera,
  AutoMovieRenderInspectionPath,
  type IAutoMovieRenderViewerSubjectBounds,
} from "@automovie/render";
import * as THREE from "three";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorLive } from "./IInspectorLive";
import { COMPOSED_INSPECTOR_VIEW } from "./COMPOSED_INSPECTOR_VIEW";
import { UNDRAWN_INSPECTOR_VIEW } from "./UNDRAWN_INSPECTOR_VIEW";
import { findInspectorCamera } from "./findInspectorCamera";

/**
 * Write the fixed view that frames what the inspection leaves drawn, from the
 * direction of the last picture.
 *
 * A selection that is one point takes the size of the nearest owner above it
 * that has one, then of the whole scene.
 *
 * @param now The mount, once it has drawn.
 * @param view The text of the view whose direction is kept, the first one drawn
 *   by default.
 */
export function frameInspectorView(
  now: Pick<IInspectorLive, "viewed" | "instance" | "inspection"> | undefined,
  view?: string,
): IAutoMovieViewerInspectorScene.IViewResult {
  const record: IAutoMovieInspectionCamera | undefined = findInspectorCamera(
    now?.viewed,
    view,
  );
  if (now === undefined || record === undefined) return UNDRAWN_INSPECTOR_VIEW;
  if (now.instance.asComposed === true) return COMPOSED_INSPECTOR_VIEW;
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
  const framed: string | null = AutoMovieRenderInspectionCamera.frame({
    record,
    bounds,
    sizes: point ? [...ownersOf(inspection), ...wholeOf(instance.scene)] : [],
    width: instance.width,
    height: instance.height,
    delivery: AutoMovieRenderInspectionCamera.readLens(instance.camera),
  });
  return framed === null
    ? {
        success: false,
        reason: "The camera already stands at the selected point.",
      }
    : { success: true, view: framed };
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
    // An owner with nothing drawn has no size to give.
    const box: IBounds | null = inspection.bounds({
      type: "pattern",
      pattern: AutoMovieRenderInspectionPath.select(path, true),
    });
    return box === null ? [] : [box];
  });
}

/** The box of a scene's objects, drawn or not. */
function wholeOf(scene: THREE.Object3D): IBounds[] {
  const box: THREE.Box3 = new THREE.Box3().setFromObject(scene);
  return box.isEmpty() ? [] : [box];
}

type IBounds = IAutoMovieRenderViewerSubjectBounds;
