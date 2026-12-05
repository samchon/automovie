import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

/**
 * Identify the diagnostic obligation of a coverage row or finding.
 *
 * Equal keys mean equal `check` and `key` strings. Separator characters in
 * either field cannot make two different pairs collide.
 */
export function createInspectionMarkCoverageKey(
  row: Pick<IAutoMovieInspectionDiagnostics.ICoverage, "check" | "key">,
): string {
  return JSON.stringify([row.check, row.key]);
}
