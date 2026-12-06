import { nclose } from "../../features/internal/nclose";

/**
 * Compare rows of numbers element by element with one absolute tolerance. Rows
 * and their lengths must match, so a missing or extra sample fails.
 */
export function nrows(
  actual: readonly (readonly number[])[],
  expected: readonly (readonly number[])[],
  eps: number = 1e-9,
): boolean {
  return (
    actual.length === expected.length &&
    actual.every(
      (row: readonly number[], k: number): boolean =>
        row.length === expected[k]!.length &&
        row.every((value: number, j: number): boolean =>
          nclose(value, expected[k]![j]!, eps),
        ),
    )
  );
}
