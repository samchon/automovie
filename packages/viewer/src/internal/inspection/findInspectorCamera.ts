import type { IAutoMovieInspectionCamera } from "@automovie/interface";

/**
 * The record of the camera a view was drawn through, of the first view drawn
 * when none is named, or undefined when it was not drawn.
 */
export function findInspectorCamera(
  viewed: ReadonlyMap<string, IAutoMovieInspectionCamera> | undefined,
  view: string | undefined,
): IAutoMovieInspectionCamera | undefined {
  return view === undefined
    ? viewed?.values().next().value
    : viewed?.get(view);
}
