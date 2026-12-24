import type { IAutoMovieInspectionLegendEntry } from "@automovie/interface";

/**
 * The legend of several pictures together: every entry once, in the order the
 * pictures give them.
 */
export function joinInspectorLegends(
  legends: readonly (readonly IAutoMovieInspectionLegendEntry[])[],
): IAutoMovieInspectionLegendEntry[] {
  const joined: Map<string, IAutoMovieInspectionLegendEntry> = new Map();
  for (const entry of legends.flat()) {
    const key: string = `${entry.color} ${entry.count} ${entry.label}`;
    if (!joined.has(key)) joined.set(key, entry);
  }
  return [...joined.values()];
}
