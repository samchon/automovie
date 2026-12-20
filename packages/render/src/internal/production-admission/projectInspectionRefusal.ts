import type {
  IAutoMovieCompilerFinding,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";

/** Preserve every compiler finding and the caller path that requested it. */
export function projectInspectionRefusal(
  check: string,
  errors: readonly IAutoMovieCompilerFinding[],
): Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage"> {
  const findings = errors.map(
    (source, index): IAutoMovieInspectionDiagnostics.IFinding => ({
      check,
      key: JSON.stringify([source.path, index]),
      code: source.kind,
      paths: [source.path],
      category: source.severity,
      confidence: "confirmed",
      message: source.reason,
      witness: {},
      source,
    }),
  );
  return {
    findings,
    coverage: findings.map(
      ({ check, key, paths }): IAutoMovieInspectionDiagnostics.ICoverage =>
        ({ check, key, paths, required: true, success: true }),
    ),
  };
}
