import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { IDrawFault } from "./IDrawFault";

/** The first occurrence names a fault shared by several materials or views. */
export function recordDrawFault(
  findings: Map<string, IAutoMovieInspectionDiagnostics.IFinding>,
  paths: readonly string[],
  { code, about, category = "error", message }: IDrawFault,
): void {
  const key: string = JSON.stringify([code, about ?? null, ...paths]);
  if (!findings.has(key))
    findings.set(key, {
      check: "drawing", key, code, paths, category, blocks: false,
      confidence: "confirmed", message, witness: {},
    });
}
