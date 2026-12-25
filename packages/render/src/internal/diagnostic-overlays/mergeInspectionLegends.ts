import type { IAutoMovieInspectionLegendEntry } from "@automovie/interface";

/**
 * Join legends into one, adding the counts of entries that share a label and a
 * colour and keeping the order in which they first appear.
 *
 * One label in two colours keeps an entry for each, so that every colour of the
 * picture is explained.
 */
export function mergeInspectionLegends(
  legends: readonly (readonly IAutoMovieInspectionLegendEntry[])[],
): IAutoMovieInspectionLegendEntry[] {
  const merged: Map<string, IAutoMovieInspectionLegendEntry> = new Map<
    string,
    IAutoMovieInspectionLegendEntry
  >();
  for (const legend of legends)
    for (const entry of legend) {
      const key: string = `${entry.color} ${entry.label}`;
      const known: IAutoMovieInspectionLegendEntry | undefined = merged.get(
        key,
      );
      if (known === undefined) merged.set(key, { ...entry });
      else known.count += entry.count;
    }
  return [...merged.values()];
}
