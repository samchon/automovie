import type { IAutoMovieInspectionCamera } from "@automovie/interface";
import {
  AutoMovieRenderInspectionCamera,
  AutoMovieRenderInspectionRequest,
} from "@automovie/render";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorLive } from "./IInspectorLive";
import { COMPOSED_INSPECTOR_VIEW } from "./COMPOSED_INSPECTOR_VIEW";
import { UNDRAWN_INSPECTOR_VIEW } from "./UNDRAWN_INSPECTOR_VIEW";
import { findInspectorCamera } from "./findInspectorCamera";

/**
 * Write the camera a view was last drawn through as a fixed view.
 *
 * @param now The mount, once it has drawn.
 * @param view The view's text, the first one drawn by default.
 */
export function holdInspectorView(
  now: Pick<IInspectorLive, "viewed" | "instance" | "inspection"> | undefined,
  view?: string,
): IAutoMovieViewerInspectorScene.IViewResult {
  const record: IAutoMovieInspectionCamera | undefined = findInspectorCamera(
    now?.viewed,
    view,
  );
  if (now === undefined || record === undefined) return UNDRAWN_INSPECTOR_VIEW;
  if (now.instance.asComposed === true) return COMPOSED_INSPECTOR_VIEW;
  // Only the film camera has no target of its own.
  const aimed: boolean =
    AutoMovieRenderInspectionRequest.parseView(record.view).type !== "film";
  return {
    success: true,
    view: AutoMovieRenderInspectionCamera.hold({
      record,
      bounds: aimed ? null : now.inspection.bounds(),
      delivery: AutoMovieRenderInspectionCamera.readLens(now.instance.camera),
    }),
  };
}
