import { AutoMovieHumanConicRelief } from "@automovie/human";
import type { IAutoMovieLoftRelief } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * A relief's twin across the median plane refuses a net that carries a
 * direction field (`IAutoMovieLoftRelief.bearing`): the field's angles turn
 * toward the original's own `turn`, so copied as they are they would cast the
 * twin's height across the median plane. Scenarios:
 *
 * 1. The same 7 by 7 net with `turn` and no field has its twin, every row's
 *    columns in the other order.
 * 2. With a field, the twin is refused.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public twin on one made net with and without a field; a twin that copied the field unreflected would pass scenario 2 and is caught.
 */
export function test_human_conic_relief_twin_bearing(): void {
  const original: IAutoMovieLoftRelief = {
    name: "made",
    stations: { start: 0, end: 10 },
    phases: { start: -0.5, end: 0.5 },
    axis: [1, 0, 0],
    turn: [0, 0, 1],
    rows: 7,
    columns: 7,
    heights: Array.from(
      { length: 49 },
      (_: unknown, k: number): number => (k === 24 ? 2 : k === 23 ? 1 : 0),
    ),
  };
  const own = {
    name: "made.twin",
    phases: { start: -0.5, end: 0.5 },
    axis: [1, 0, 0] as [number, number, number],
    turn: [0, 0, -1] as [number, number, number],
  };

  // 1.
  const twin: IAutoMovieLoftRelief = AutoMovieHumanConicRelief.twin(
    original,
    own,
  );
  TestValidator.equals(
    "the twin's heights are the original's with each row reversed",
    [...twin.heights],
    Array.from(
      { length: 49 },
      (_: unknown, k: number): number => original.heights[Math.floor(k / 7) * 7 + (6 - (k % 7))]!,
    ),
  );

  // 2.
  TestValidator.error("a net with a direction field has no twin", () =>
    AutoMovieHumanConicRelief.twin(
      { ...original, bearing: { turn: new Array<number>(49).fill(0) } },
      own,
    ),
  );
}
