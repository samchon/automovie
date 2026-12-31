import type {
  IAutoMovieCompilerFinding,
  IAutoMovieConstraintError,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";

/**
 * Preserve every compiler or constraint finding and the caller path that requested it.
 *
 * @param given Whether the request gave a value all the same. Its findings then belong
 *   to the picture and do not stop a delivery.
 */
export function projectInspectionRefusal(
  check: string,
  errors: readonly (IAutoMovieCompilerFinding | IAutoMovieConstraintError)[],
  given: boolean = false,
): Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage"> {
  const findings = errors.map(
    (source, index): IAutoMovieInspectionDiagnostics.IFinding => ({
      check,
      key: JSON.stringify([source.path, index, ...(given ? ["given"] : [])]),
      code: source.kind,
      paths: [source.path],
      category: source.severity,
      ...(given ? { blocks: false } : {}),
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
