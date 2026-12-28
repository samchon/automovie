import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import { AutoMovieRenderInspectionPath } from "@automovie/render";

import { listFindingSubjects } from "./listFindingSubjects";

/**
 * Write the patterns that select the objects a finding concerns, each once and
 * in the finding's order.
 *
 * A drawn path is selected alone, and a path that only leads to drawn objects
 * with everything beneath it. Any other is returned as not drawn; no object of
 * a similar name stands in for it.
 *
 * @param finding The finding.
 * @param drawn The inspection paths the mounted subject draws.
 */
export function selectFindingSubjects(
  finding: IAutoMovieInspectionDiagnostics.IFinding,
  drawn: readonly string[],
): ISelectedFindingSubjects {
  const known: Set<string> = new Set();
  const ancestors: Set<string> = new Set();
  for (let i: number = 0; i < drawn.length; ++i) {
    const item: string = drawn[i]!;
    known.add(item);
    let slash: number = item.indexOf("/");
    while (slash !== -1) {
      ancestors.add(item.slice(0, slash));
      slash = item.indexOf("/", slash + 1);
    }
  }
  const patterns: Set<string> = new Set();
  const undrawn: Set<string> = new Set();
  for (const { path } of listFindingSubjects(finding)) {
    if (known.has(path))
      patterns.add(AutoMovieRenderInspectionPath.select(path, false));
    else if (path !== "" && ancestors.has(path))
      patterns.add(AutoMovieRenderInspectionPath.select(path, true));
    else undrawn.add(path);
  }
  return { patterns: [...patterns], undrawn: [...undrawn] };
}

interface ISelectedFindingSubjects {
  /** Request patterns of the drawn objects. */
  readonly patterns: string[];

  /** Paths of the objects that are not drawn. */
  readonly undrawn: string[];
}
