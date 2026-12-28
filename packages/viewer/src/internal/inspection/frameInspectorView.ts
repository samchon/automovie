import type { IAutoMovieInspectionCamera } from "@automovie/interface";
import {
  AutoMovieRenderInspectionCamera,
  type IAutoMovieRenderViewerSubjectBounds,
} from "@automovie/render";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorLive } from "./IInspectorLive";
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
    sizes: point
      ? AutoMovieRenderInspectionCamera.fallbackBounds(
          inspection,
          instance.scene,
        )
      : [],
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

type IBounds = IAutoMovieRenderViewerSubjectBounds;
