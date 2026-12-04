import { test_engine_motion_window_sample_times as verify } from "../../../../../packages/engine/src/motion/test_engine_motion_window_sample_times.test";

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
  verify();
}
