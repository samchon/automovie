import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

/**
 * `AutoMovieEngineKeyframeSearch.segment` owns the exact-key bias that clip,
 * motion and knot samplers request explicitly.
 *
 * Scenarios:
 *
 * 1. On keys [0, 1, 2, 3], an exact interior key selects the segment ending there
 *    under "previous" and the segment starting there under "next".
 * 2. An interior non-key time selects its straddling segment under both ties.
 * 3. Times before the first key or after the last select the end segments, and
 *    both end keys keep their end segment under either tie.
 */
export function test_engine_math_keyframe_search_segment(): void {
  const keys: readonly number[] = [0, 1, 2, 3];
  function segment(
    time: number,
    tie: AutoMovieEngineKeyframeSearch.Tie,
  ): number {
    return AutoMovieEngineKeyframeSearch.segment(
      keys.length,
      (index: number): number => keys[index]!,
      time,
      tie,
    );
  }
  const times: readonly number[] = [-1, 0, 1, 1.5, 2, 3, 5];
  TestValidator.equals(
    "an exact interior key ends the preceding segment",
    times.map((time: number): number => segment(time, "previous")),
    [0, 0, 0, 1, 1, 2, 2],
  );
  TestValidator.equals(
    "an exact interior key starts the following segment",
    times.map((time: number): number => segment(time, "next")),
    [0, 0, 1, 1, 2, 2, 2],
  );
}
