import type { IAutoMovieErrorBase, IAutoMovieResult } from "@automovie/interface";

import { previewFindings } from "../../stage/previewFindings";

export type Take = <T, F>(result: IAutoMovieResult<T, IAutoMovieErrorBase, F>) => T | F;

/** Keep the findings in compilation order, including those of usable partial results. */
export function collectMotion<Value>(
  compile: (take: Take, findings: readonly IAutoMovieErrorBase[]) => Value,
  previous: readonly IAutoMovieErrorBase[] = [],
): {
  readonly value: Value;
  readonly findings: readonly IAutoMovieErrorBase[];
  readonly errors: number;
  readonly warnings: number;
} {
  const findings: IAutoMovieErrorBase[] = [...previous];
  function take<T, F>(result: IAutoMovieResult<T, IAutoMovieErrorBase, F>): T | F {
    findings.push(...previewFindings(result));
    return result.value;
  }
  const value: Value = compile(take, findings);
  let errors = 0;
  for (const finding of findings)
    if (finding.severity === "error") ++errors;
  return { value, findings, errors, warnings: findings.length - errors };
}
