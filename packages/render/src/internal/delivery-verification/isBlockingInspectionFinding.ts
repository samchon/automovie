import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

/**
 * Decide whether a finding stops a delivery: a confirmed one whose checker says
 * so, or a confirmed error whose checker says nothing.
 */
export function isBlockingInspectionFinding(
  finding: IAutoMovieInspectionDiagnostics.IFinding,
): boolean {
  return (
    finding.confidence === "confirmed" &&
    (finding.blocks ?? finding.category === "error")
  );
}
