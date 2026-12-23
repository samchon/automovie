import type { IAutoMovieInspectionView } from "@automovie/interface";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";

/**
 * The index of the option that a view is, or -1 for a named view the scene does
 * not have. A name without its kind is the scene's camera before it is a
 * viewpoint, as the drawing resolves it.
 */
export function findInspectorViewOption(
  options: readonly IAutoMovieViewerInspectorScene.IViewOption[],
  view: IAutoMovieInspectionView,
): number {
  if (view.type !== "named")
    return options.findIndex(({ kind }): boolean => kind === view.type);
  const kinds: ("scene" | "viewpoint")[] =
    view.from === undefined ? ["scene", "viewpoint"] : [view.from];
  for (const kind of kinds) {
    const index: number = options.findIndex(
      (option): boolean => option.kind === kind && option.name === view.name,
    );
    if (index !== -1) return index;
  }
  return -1;
}
