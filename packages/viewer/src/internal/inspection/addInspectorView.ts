import type { IAutoMovieInspectionViewNamed } from "@automovie/interface";
import { AutoMovieRenderInspectionRequest } from "@automovie/render";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import { chooseInspectorView } from "./chooseInspectorView";

/**
 * The text of the first view of a subject that a request does not draw yet, or
 * null when it draws every one. A camera by coordinates has no place to start
 * from, so it is not offered.
 */
export function addInspectorView(
  options: readonly IAutoMovieViewerInspectorScene.IViewOption[],
  views: readonly string[],
  fit: Pick<IAutoMovieInspectionViewNamed, "orthographic" | "follow" | "focus">,
): string | null {
  for (const option of options) {
    if (option.kind === "fixed") continue;
    const text: string = AutoMovieRenderInspectionRequest.formatView(
      option.kind === "film"
        ? { type: "film" }
        : chooseInspectorView(options, option, fit),
    );
    if (!views.includes(text)) return text;
  }
  return null;
}
