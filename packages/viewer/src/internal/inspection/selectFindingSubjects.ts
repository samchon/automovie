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
  const known: ReadonlySet<string> = new Set(drawn);
  const patterns: Set<string> = new Set();
  const undrawn: Set<string> = new Set();
  for (const { path } of listFindingSubjects(finding)) {
    const beneath: string = AutoMovieRenderInspectionPath.select(path, true);
    if (known.has(path))
      patterns.add(AutoMovieRenderInspectionPath.select(path, false));
    else if (
      path !== "" &&
      drawn.some((other: string): boolean =>
        AutoMovieRenderInspectionPath.matches(other, beneath),
      )
    )
      patterns.add(beneath);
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
