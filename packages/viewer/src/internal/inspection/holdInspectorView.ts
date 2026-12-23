import {
  AutoMovieRenderInspectionCamera,
  AutoMovieRenderInspectionRequest,
} from "@automovie/render";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorLive } from "./IInspectorLive";
import { UNDRAWN_INSPECTOR_VIEW } from "./UNDRAWN_INSPECTOR_VIEW";

/** Write the camera of the last picture as a fixed view. */
export function holdInspectorView(
  now: Pick<IInspectorLive, "viewed" | "instance" | "inspection"> | undefined,
): IAutoMovieViewerInspectorScene.IViewResult {
  if (now?.viewed === undefined) return UNDRAWN_INSPECTOR_VIEW;
  // Only the film camera has no target of its own.
  const aimed: boolean =
    AutoMovieRenderInspectionRequest.parseView(now.viewed.view).type !== "film";
  return {
    success: true,
    view: AutoMovieRenderInspectionCamera.hold({
      record: now.viewed,
      bounds: aimed ? null : now.inspection.bounds(),
      delivery: now.instance.camera,
    }),
  };
}
