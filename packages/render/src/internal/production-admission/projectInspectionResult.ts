import type {
  IAutoMovieCompilerFinding,
  IAutoMovieConstraintError,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieResult,
} from "@automovie/interface";

import { projectInspectionRefusal } from "./projectInspectionRefusal";

/** Project everything that a result tells: why it was refused, and what goes with its value. */
export function projectInspectionResult(
  check: string,
  result: IAutoMovieResult<unknown, IAutoMovieCompilerFinding | IAutoMovieConstraintError, unknown>,
): Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage"> {
  const refused: ReturnType<typeof projectInspectionRefusal> = projectInspectionRefusal(
    check,
    result.success ? [] : result.errors,
  );
  const given: ReturnType<typeof projectInspectionRefusal> = projectInspectionRefusal(
    check,
    result.warnings ?? [],
    true,
  );
  return {
    findings: [...refused.findings, ...given.findings],
    coverage: [...refused.coverage, ...given.coverage],
  };
}
