import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

/** Only confirmed errors block delivery. */
export function isBlockingInspectionFinding(
  finding: IAutoMovieInspectionDiagnostics.IFinding,
): boolean {
  return finding.confidence === "confirmed" && finding.category === "error";
}
