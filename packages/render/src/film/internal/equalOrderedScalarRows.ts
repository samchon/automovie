import { equalOrderedScalars } from "./equalOrderedScalars";

/*
 * Compare two ordered lists of scalar rows by value, such as a downmix matrix
 * `[[0.5, 0.5]]`: equal when they have as many rows and each row pair is equal
 * by `equalOrderedScalars`.
 */
export function equalOrderedScalarRows(
  left: readonly (readonly equalOrderedScalars.Scalar[])[],
  right: readonly (readonly equalOrderedScalars.Scalar[])[],
): boolean {
  return (
    left.length === right.length &&
    left.every(
      (row: readonly equalOrderedScalars.Scalar[], at: number): boolean =>
        equalOrderedScalars(row, right[at]!),
    )
  );
}
