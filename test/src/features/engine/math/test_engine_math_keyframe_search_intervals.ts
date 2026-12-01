import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

/**
 * `AutoMovieEngineKeyframeSearch.firstAfter` passes over equal keys, and
 * `firstContaining` reads the earliest-listed closed interval holding a time.
 *
 * Scenarios:
 *
 * 1. On keys 0, 1, 1, 2 the first key after 1 is index 3, the first at or
 *    after 1 is index 1, and the first after 2 is the key count.
 * 2. Phases 0-1, 1-2 and 2-3 that touch read the earlier phase at a shared
 *    end, and none outside 0-3.
 * 3. Overlapping intervals 0-10 listed after 2-4 and 4-6 read 2-4 at 3 and at
 *    4, 4-6 at 5, and 0-10 at 1, 7 and 10; an inverted interval holds nothing.
 * 4. A lone interval reads itself within its ends and nothing beyond them, and
 *    no intervals read nothing.
 */
export function test_engine_math_keyframe_search_intervals(): void {
  // 1.
  const keys: number[] = [0, 1, 1, 2];
  function at(index: number): number {
    return keys[index]!;
  }
  TestValidator.equals(
    "the first key after a repeated time passes every equal key",
    [
      AutoMovieEngineKeyframeSearch.firstAfter(keys.length, at, 1),
      AutoMovieEngineKeyframeSearch.firstAtOrAfter(keys.length, at, 1),
      AutoMovieEngineKeyframeSearch.firstAfter(keys.length, at, 2),
    ],
    [3, 1, 4],
  );

  // 2.
  interface IPhase extends AutoMovieEngineKeyframeSearch.IInterval {
    name: string;
  }
  const phases: IPhase[] = [
    { name: "a", from: 0, to: 1 },
    { name: "b", from: 1, to: 2 },
    { name: "c", from: 2, to: 3 },
  ];
  const phase: (time: number) => IPhase | undefined =
    AutoMovieEngineKeyframeSearch.firstContaining(phases);
  TestValidator.equals(
    "touching phases give a shared end to the earlier one",
    [-0.5, 0, 0.5, 1, 1.5, 2, 3, 3.5].map(
      (t: number): string | undefined => phase(t)?.name,
    ),
    [undefined, "a", "a", "a", "b", "b", "c", undefined],
  );

  // 3.
  const layered: IPhase[] = [
    { name: "first", from: 2, to: 4 },
    { name: "second", from: 4, to: 6 },
    { name: "inverted", from: 8, to: 7 },
    { name: "base", from: 0, to: 10 },
  ];
  const layer: (time: number) => IPhase | undefined =
    AutoMovieEngineKeyframeSearch.firstContaining(layered);
  TestValidator.equals(
    "overlapping intervals read the earliest listed",
    [1, 3, 4, 5, 7, 7.5, 10, 10.5].map(
      (t: number): string | undefined => layer(t)?.name,
    ),
    ["base", "first", "first", "second", "base", "base", "base", undefined],
  );

  // 4.
  type Reader = (
    time: number,
  ) => AutoMovieEngineKeyframeSearch.IInterval | undefined;
  const lone: Reader = AutoMovieEngineKeyframeSearch.firstContaining([
    { from: 1, to: 2 },
  ]);
  const none: Reader = AutoMovieEngineKeyframeSearch.firstContaining([]);
  TestValidator.equals(
    "a lone interval holds its own ends only",
    [lone(1) !== undefined, lone(2) !== undefined, lone(2.5), none(1)],
    [true, true, undefined, undefined],
  );
}
