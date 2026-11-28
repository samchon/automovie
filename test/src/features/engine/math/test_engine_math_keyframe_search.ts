import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

/**
 * An exact interior key selects the segment specified by its caller's tie rule.
 *
 * Scenarios:
 *
 * 1. Just below and above a key, both rules select the enclosing segment.
 * 2. At that key, a clip-style previous rule and a knot-style next rule select
 *    different segments.
 * 3. A finite time beyond either endpoint selects the nearest segment.
 */
export function test_engine_math_keyframe_search(): void {
  const keys: readonly number[] = [0, 0.5, 1.5, 3];

  function timeAt(index: number): number {
    return keys[index]!;
  }
  function segment(
    seconds: number,
    tie: AutoMovieEngineKeyframeSearch.Tie,
  ): number {
    return AutoMovieEngineKeyframeSearch.segment(
      keys.length,
      timeAt,
      seconds,
      tie,
    );
  }
  for (const tie of ["previous", "next"] as const) {
    TestValidator.equals(
      tie + " before the interior key",
      segment(1.49, tie),
      1,
    );
    TestValidator.equals(
      tie + " after the interior key",
      segment(1.51, tie),
      2,
    );
    TestValidator.equals(tie + " before the clock", segment(-1, tie), 0);
    TestValidator.equals(tie + " after the clock", segment(4, tie), 2);
  }
  TestValidator.equals(
    "exact key belongs to the preceding interval",
    segment(1.5, "previous"),
    1,
  );
  TestValidator.equals(
    "exact key belongs to the following interval",
    segment(1.5, "next"),
    2,
  );
}
