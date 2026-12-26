import type { IAutoMovieErrorBase, IAutoMovieResult } from "@automovie/interface";

/** Collect every finding, including those beside a drawable partial result. */
export function collect<T, F>(
  findings: IAutoMovieErrorBase[],
  result: IAutoMovieResult<T, IAutoMovieErrorBase, F>,
): T | F {
  if (!result.success) findings.push(...result.errors);
  findings.push(...(result.warnings ?? []));
  return result.value;
}
