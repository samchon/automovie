import { AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * `segmentSegmentDistanceSquared` and `pointSegmentDistanceSquared` read the
 * squares of the distances their plain entries read.
 *
 * Scenarios:
 *
 * 1. Skew segments whose lines pass 3 apart read 9, crossing ones 0, and
 *    collinear ones with a gap of 2 read 4.
 * 2. One point against itself reads 0.
 * 3. A point 3 and 4 from a segment's end, beyond it, reads 25; beside its
 *    middle at 2 it reads 4.
 * 4. Over 200 seeded pairs each square equals its distance's square.
 */
export function test_engine_math_distance_squared(): void {
  function p(x: number, y: number, z: number): IAutoMovieVector3 {
    return { x, y, z };
  }
  // 1.
  TestValidator.equals(
    "segments",
    [
      AutoMovieEngineMath.segmentSegmentDistanceSquared(
        p(-1, 0, 0),
        p(1, 0, 0),
        p(0, 3, 1),
        p(0, 3, -1),
      ),
      AutoMovieEngineMath.segmentSegmentDistanceSquared(
        p(-1, 0, 0),
        p(1, 0, 0),
        p(0, -1, 0),
        p(0, 1, 0),
      ),
      AutoMovieEngineMath.segmentSegmentDistanceSquared(
        p(0, 0, 0),
        p(1, 0, 0),
        p(3, 0, 0),
        p(4, 0, 0),
      ),
      // 2.
      AutoMovieEngineMath.segmentSegmentDistanceSquared(
        p(5, 5, 5),
        p(5, 5, 5),
        p(5, 5, 5),
        p(5, 5, 5),
      ),
    ],
    [9, 0, 4, 0],
  );

  // 3.
  TestValidator.equals(
    "a point",
    [
      AutoMovieEngineMath.pointSegmentDistanceSquared(
        p(4, 4, 0),
        p(-1, 0, 0),
        p(1, 0, 0),
      ),
      AutoMovieEngineMath.pointSegmentDistanceSquared(
        p(0, 0, 2),
        p(-1, 0, 0),
        p(1, 0, 0),
      ),
      AutoMovieEngineMath.pointSegmentDistanceSquared(
        p(1, 1, 1),
        p(1, 1, 1),
        p(1, 1, 1),
      ),
    ],
    [25, 4, 0],
  );

  // 4.
  function at(pair: number, point: number): IAutoMovieVector3 {
    const value = (axis: number): number =>
      2 * AutoMovieEngineMath.seededValue(pair, point, axis) - 1;
    return p(value(0), value(1), value(2));
  }
  for (let pair: number = 0; pair < 200; ++pair) {
    const [a, b, c, d]: IAutoMovieVector3[] = [0, 1, 2, 3].map(
      (point: number): IAutoMovieVector3 => at(pair, point),
    );
    const segment: number = AutoMovieEngineMath.segmentSegmentDistance(
      a!,
      b!,
      c!,
      d!,
    );
    const point: number = AutoMovieEngineMath.pointSegmentDistance(a!, c!, d!);
    TestValidator.predicate(
      `the squares agree at pair ${pair}`,
      nclose(
        AutoMovieEngineMath.segmentSegmentDistanceSquared(a!, b!, c!, d!),
        segment * segment,
        1e-12,
      ) &&
        nclose(
          AutoMovieEngineMath.pointSegmentDistanceSquared(a!, c!, d!),
          point * point,
          1e-12,
        ),
    );
  }
}
