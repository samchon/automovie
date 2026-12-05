import { equalOrderedScalars } from "./equalOrderedScalars";
import type { OrderedScalar } from "./OrderedScalar";

/**
 * Compare two ordered lists of scalar rows by value, such as a downmix matrix
 * `[[0.5, 0.5]]`: equal when they have as many rows and each row pair is equal
 * by `equalOrderedScalars`.
 */
export function equalOrderedScalarRows(
  left: readonly (readonly OrderedScalar[])[],
  right: readonly (readonly OrderedScalar[])[],
): boolean {
  return (
    left.length === right.length &&
    left.every(
      (row: readonly OrderedScalar[], at: number): boolean =>
        equalOrderedScalars(row, right[at]!),
    )
  );
}
