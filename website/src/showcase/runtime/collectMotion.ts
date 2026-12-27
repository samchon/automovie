import type { IAutoMovieErrorBase, IAutoMovieResult } from "@automovie/interface";

type Take = <T, F>(result: IAutoMovieResult<T, IAutoMovieErrorBase, F>) => T | F;

/** Keep the findings in compilation order, including those of usable partial results. */
export function collectMotion<Value>(compile: (take: Take) => Value): {
  readonly value: Value;
  readonly findings: readonly IAutoMovieErrorBase[];
  readonly errors: number;
  readonly warnings: number;
} {
  const findings: IAutoMovieErrorBase[] = [];
  function take<T, F>(result: IAutoMovieResult<T, IAutoMovieErrorBase, F>): T | F {
    if (result.warnings) findings.push(...result.warnings);
    if (!result.success) findings.push(...result.errors);
    return result.value;
  }
  const value: Value = compile(take);
  let errors = 0;
  for (const finding of findings)
    if (finding.severity === "error") ++errors;
  return { value, findings, errors, warnings: findings.length - errors };
}
