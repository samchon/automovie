import { test_engine_math_keyframe_search_segment as verify } from "../../../../../packages/engine/src/math/test_engine_math_keyframe_search_segment.test";

/**
 * `AutoMovieEngineKeyframeSearch.prepareSegment` owns the exact-key bias that clip,
 * motion and knot samplers request explicitly.
 *
 * Scenarios:
 *
 * 1. On keys [0, 1, 2, 3], an exact interior key selects the segment ending there
 *    under "previous" and the segment starting there under "next".
 * 2. An interior non-key time selects its straddling segment under both ties.
 * 3. Times before the first key or after the last select the end segments, and
 *    both end keys keep their end segment under either tie.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers interior ties and end-segment selection on a clock in seconds.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares both tie policies for the same four keys and reads the same seconds from both.
 * @evidence contracts/development/testing.md#independent-expectations The adjacent key pairs give the enumerated segment indices, with only the interior ties differing by policy.
 */
export function test_engine_math_keyframe_search_segment(): void {
  verify();
}
