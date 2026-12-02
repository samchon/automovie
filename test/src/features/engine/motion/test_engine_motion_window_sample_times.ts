import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * `prepareWindowSampleTimes` lists the sample instants from `start` to `end` at a
 * rate, ending exactly on `end` without a duplicate.
 *
 * Scenarios:
 *
 * 1. 2 s to 3 s at 2 Hz is [2, 2.5, 3].
 * 2. At 3 Hz the 0 to 1 s window contains four samples, and the 0 to 1.1 s window
 *    ends at exactly 1.1 s.
 * 3. A zero-width window is the one instant.
 * 4. A large start coalesces every sample that rounds to either endpoint.
 * 5. Opposite finite ends retain their binary quarter-grid even when their total
 *    span or a local offset exceeds binary64.
 * 6. A backwards window or zero rate is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names exact start and end samples, whole and partial intervals, a zero-width singleton, duplicate coalescing, and a very wide finite span.
 * @evidence contracts/development/testing.md#behavioral-verification Calls `prepareWindowSampleTimes` with explicit windows and rates. It checks the whole integer and extreme grids, the count or terminal sample in the fractional cases, and the singleton for zero length.
 * @evidence contracts/development/testing.md#independent-expectations At 2 Hz, the 2–3 s grid is [2, 2.5, 3]. At 2^53 a 0.25 s step is below the local 2 s spacing, leaving only the two represented ends. For the wide span a rate of 2^-1022 gives a 2^1022 step and seven exact symmetric instants.
 */
export function test_engine_motion_window_sample_times(): void {
  TestValidator.equals(
    "a whole number of steps",
    AutoMovieEngineMotionSampling.prepareWindowSampleTimes(2, 3, 2),
    [2, 2.5, 3],
  );
  TestValidator.equals(
    "four instants",
    AutoMovieEngineMotionSampling.prepareWindowSampleTimes(0, 1, 3).length,
    4,
  );
  TestValidator.equals(
    "the last instant is the end",
    AutoMovieEngineMotionSampling.prepareWindowSampleTimes(0, 1.1, 3).at(-1),
    1.1,
  );
  TestValidator.equals(
    "an empty window",
    AutoMovieEngineMotionSampling.prepareWindowSampleTimes(0, 0, 24),
    [0],
  );
  const start: number = 2 ** 53;
  const end: number = start + 2;
  const narrow: number[] =
    AutoMovieEngineMotionSampling.prepareWindowSampleTimes(start, end, 4);
  TestValidator.predicate(
    "spacing below the local ulp leaves precisely the two represented instants",
    narrow.length === 2 &&
      nclose(narrow[0]!, start, 0) &&
      nclose(narrow[1]!, end, 0),
  );
  const limit: number = 2 ** 1023;
  const endpoint: number = 1.5 * limit;
  const wide: number[] = AutoMovieEngineMotionSampling.prepareWindowSampleTimes(
    -endpoint,
    endpoint,
    2 ** -1022,
  );
  const expected: readonly number[] = [
    -endpoint,
    -limit,
    -limit / 2,
    0,
    limit / 2,
    limit,
    endpoint,
  ];
  TestValidator.predicate(
    "half-scaled arithmetic preserves all seven long-window sample instants",
    wide.length === expected.length &&
      expected.every((time, index): boolean => nclose(wide[index]!, time, 0)),
  );
  TestValidator.error("a backwards window is refused", () =>
    AutoMovieEngineMotionSampling.prepareWindowSampleTimes(3, 2, 24),
  );
  TestValidator.error("a nonempty window with zero rate is refused", () =>
    AutoMovieEngineMotionSampling.prepareWindowSampleTimes(2, 3, 0),
  );
}
