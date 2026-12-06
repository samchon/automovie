import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

/**
 * Address an obligation without delimiter ambiguities in its owner fields.
 */
export function captureFindingObligationKey(
  scope: string,
  row: Pick<IAutoMovieInspectionDiagnostics.ICoverage, "check" | "key">,
): string {
  return JSON.stringify([scope, row.check, row.key]);
}
