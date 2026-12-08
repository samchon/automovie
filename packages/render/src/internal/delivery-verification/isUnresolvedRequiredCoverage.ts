import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

/** Required deferred or unsupported coverage remains open for delivery. */
export function isUnresolvedRequiredCoverage(
  coverage: IAutoMovieInspectionDiagnostics.ICoverage,
): boolean {
  return (
    coverage.required &&
    !coverage.success &&
    (coverage.type === "deferred" || coverage.type === "unsupported")
  );
}
