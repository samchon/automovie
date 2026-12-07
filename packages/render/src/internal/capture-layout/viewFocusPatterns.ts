import type { IAutoMovieInspectionView } from "@automovie/interface";

/**
 * The focus pattern a named view carries, as a one-entry list or none.
 */
export function viewFocusPatterns(
  view: IAutoMovieInspectionView,
): ["focus", string][] {
  if (view.type === "named" && view.focus?.type === "pattern")
    return [["focus", view.focus.pattern]];
  return [];
}
