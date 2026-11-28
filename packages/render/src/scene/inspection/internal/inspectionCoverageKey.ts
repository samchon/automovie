import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

/* Keep check and key unambiguous even when either contains separators. */
export function inspectionCoverageKey(
  row: Pick<IAutoMovieInspectionDiagnostics.ICoverage, "check" | "key">,
): string {
  return JSON.stringify([row.check, row.key]);
}
