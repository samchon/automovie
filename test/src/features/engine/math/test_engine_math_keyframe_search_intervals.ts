import { test_engine_math_keyframe_search_intervals as verify } from "../../../../../packages/engine/src/math/test_engine_math_keyframe_search_intervals.test";

/**
 * `AutoMovieEngineKeyframeSearch.prepareFirstAfter` passes over equal keys, and
 * `prepareFirstContaining` reads the earliest-listed half-open interval holding a time.
 *
 * Scenarios:
 *
 * 1. On keys 0, 1, 1, 2 the first key after 1 is index 3, the first at or
 *    after 1 is index 1, and the first after 2 is the key count.
 * 2. Phases 0-1, 1-2 and 2-3 that touch read the later phase at its
 *    start, and none before 0 or at or after 3.
 * 3. Overlapping intervals 0-10 listed after 2-4 and 4-6 read 2-4 at 3 and
 *    4-6 at 4 and 5, and 0-10 at 1 and 7; an inverted interval holds nothing.
 * 4. A lone interval includes its start and excludes its end, and
 *    no intervals read nothing.
 */
export function test_engine_math_keyframe_search_intervals(): void {
  verify();
}
