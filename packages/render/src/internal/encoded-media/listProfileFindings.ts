import type { IAutoMovieProductionProfileFinding } from "@automovie/interface";

/** Keep the comparisons, as field, expected and observed value, that differ. */
export function listProfileFindings(
  media: IAutoMovieProductionProfileFinding["media"],
  comparisons: readonly (readonly [field: string, expected: unknown, observed: unknown])[],
): IAutoMovieProductionProfileFinding[] {
  return comparisons
    .filter(([, expected, observed]): boolean => expected !== observed)
    .map(([field, expected, observed]): IAutoMovieProductionProfileFinding => ({
      media,
      field,
      expected: String(expected),
      observed: String(observed),
    }));
}
