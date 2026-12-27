import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

/** A drawing check ran even when it found an omission. */
export function drawFaultRows(
  records: ReadonlyMap<string, IAutoMovieInspectionDiagnostics.IFinding>,
): Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage"> {
  const findings: IAutoMovieInspectionDiagnostics.IFinding[] = [
    ...records.values(),
  ];
  return {
    findings,
    coverage: findings.map(({ check, key, paths }) => ({
      check,
      key,
      paths,
      required: false,
      success: true,
    })),
  };
}
