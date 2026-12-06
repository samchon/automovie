import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

/**
 * Test whether one obligation has the same outcome and policy at both samples.
 */
export function sameCoverage(
  previous: IAutoMovieInspectionDiagnostics.ICoverage,
  current: IAutoMovieInspectionDiagnostics.ICoverage,
): boolean {
  if (
    previous.required !== current.required ||
    (previous.success ? "checked" : previous.type) !==
      (current.success ? "checked" : current.type) ||
    previous.basis !== current.basis ||
    previous.paths?.length !== current.paths?.length ||
    previous.paths?.some((path, index) => path !== current.paths?.[index]) ===
      true
  )
    return false;
  if (previous.success || current.success) return true;
  return previous.reason === current.reason;
}
