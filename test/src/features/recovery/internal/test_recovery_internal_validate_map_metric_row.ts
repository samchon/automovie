import { AutoMovieRecoveryCameraMap } from "@automovie/recovery";
import { TestValidator } from "@nestia/e2e";

/**
 * `validateRecoveryMapMetricRow` admits a sparse row whose column indices are
 * strictly increasing inside the row width and pair one-to-one with values.
 *
 * Scenarios:
 *
 * 1. Indices [0, 2] with two values in width 3 are admitted.
 * 2. Repeated [1, 1], descending [2, 0] and out-of-width [3] indices refuse.
 * 3. Two indices with one value, and a zero width, refuse.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names increasing original column indices and matching values.
 * @evidence contracts/development/testing.md#behavioral-verification Admits a sparse row and exercises ordering, pairing and width checks before any metric action.
 * @evidence contracts/development/testing.md#independent-expectations Width three admits addresses zero and two. An authored zero value and negative offset are valid.
 */
export function test_recovery_internal_validate_map_metric_row(): void {
  AutoMovieRecoveryCameraMap.validateMapMetricRow(
    { indices: [0, 2], values: [0, -1], offset: -0.5 },
    3,
  );
  for (const indices of [[1, 1], [2, 0], [3]])
    TestValidator.error(`indices ${indices.join(", ")}`, (): void =>
      AutoMovieRecoveryCameraMap.validateMapMetricRow(
        { indices, values: indices.map((): number => 1), offset: 0 },
        3,
      ),
    );
  TestValidator.error("unpaired values", (): void =>
    AutoMovieRecoveryCameraMap.validateMapMetricRow(
      { indices: [0, 1], values: [1], offset: 0 },
      3,
    ),
  );
  TestValidator.error("a zero width", (): void =>
    AutoMovieRecoveryCameraMap.validateMapMetricRow(
      { indices: [], values: [], offset: 0 },
      0,
    ),
  );
}
