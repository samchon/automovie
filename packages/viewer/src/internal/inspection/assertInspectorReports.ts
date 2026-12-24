import type { IAutoMovieRenderDrawScene } from "@automovie/render";

/** Refuse a subject whose own reports cannot be told apart. */
export function assertInspectorReports(
  name: string,
  reports: readonly IAutoMovieRenderDrawScene.IReport[] = [],
): void {
  const ids: Set<string> = new Set();
  for (const { id } of reports) {
    if (id.startsWith("automovie."))
      throw new Error(
        `Subject "${name}" names a report "${id}". Names that begin with "automovie." are the inspector's own.`,
      );
    if (ids.has(id))
      throw new Error(`Subject "${name}" names the report "${id}" twice.`);
    ids.add(id);
  }
}
