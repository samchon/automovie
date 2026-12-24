import { AutoMovieRenderInspectionPath } from "@automovie/render";

/**
 * The patterns of a list that name one path itself, with what is beneath it or
 * alone, however they are written.
 */
export function ownInspectorPatterns(
  patterns: readonly string[],
  path: string,
): string[] {
  return patterns.filter(
    (pattern: string): boolean =>
      AutoMovieRenderInspectionPath.readSelection(pattern)?.path === path,
  );
}
