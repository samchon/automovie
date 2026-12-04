import type {
  AutoMovieVector2Tuple,
  IAutoMovieCompactCurveApproximation,
  IAutoMoviePiecewisePlanarCurveSource,
} from "@automovie/interface";

import {
  assert,
  describe,
  test,
} from "../../../../tooling/test-runner/src/support/unit";
import {
  AutoMovieRecoveryCompactApproximation as CompactApproximation,
  AutoMovieRecoveryConicApproximation,
} from "../index";

describe("AutoMovieRecoveryCompactApproximation", (): void => {
  test(
    "approximate merges polynomial pieces within the degree and work budgets",
    (): void => {
      const options: IAutoMovieCompactCurveApproximation.IOptions = {
        toleranceMm: 1e-4,
        degree: 3,
        maximumPieces: 128,
        maximumDepth: 12,
        maximumQueries: 100000,
      };
      const knots: number[] = Array.from(
        { length: 15 },
        (_v: unknown, i: number): number => (i + 1) / 16,
      );
      const cubic: IAutoMoviePiecewisePlanarCurveSource = {
        domain: { start: 0, end: 1 },
        knots,
        breaks: [],
        closed: false,
        evaluate: (t: number): Readonly<AutoMovieVector2Tuple> => {
          const y: number = t * t + 0.1 * t ** 3;
          return [250 + 3 * t + 2 * y, -400 - t + 4 * y];
        },
        derivative: (
          t: number,
          order: 1 | 2 | 3 | 4 | 5,
        ): Readonly<AutoMovieVector2Tuple> => {
          const y: number =
            order === 1
              ? 2 * t + 0.3 * t * t
              : order === 2
                ? 2 + 0.6 * t
                : order === 3
                  ? 0.6
                  : 0;
          return [
            3 * (order === 1 ? 1 : 0) + 2 * y,
            -(order === 1 ? 1 : 0) + 4 * y,
          ];
        },
      };
      const fitted: IAutoMovieCompactCurveApproximation.IResult = CompactApproximation.approximate(
        cubic,
        options,
      );
      for (const maximumQueries of [0, -1]) {
        const refusal: IAutoMovieCompactCurveApproximation.IResult = CompactApproximation.approximate(
          cubic,
          { ...options, maximumQueries },
        );
        assert.ok(
          refusal.status === "refused" && refusal.queries === 0,
          `invalid query budget ${maximumQueries} refuses before sampling`,
        );
      }
      const invalidKnot: IAutoMovieCompactCurveApproximation.IResult =
        CompactApproximation.approximate({ ...cubic, knots: [cubic.domain.start] }, options);
      assert.ok(
        invalidKnot.status === "refused" && invalidKnot.queries === 0,
        "a knot on the domain boundary refuses before sampling",
      );
      assert.equal(fitted.status, "complete", "cubic complete");
      assert.equal(fitted.pieces.length, 1, "sixteen pieces become one");
      for (let i: number = 0; i <= 137; ++i)
        assert.ok(
          AutoMovieRecoveryConicApproximation.distance(
            CompactApproximation.evaluate(fitted.pieces[0]!, i / 137),
            cubic.evaluate(i / 137),
          ) < 1e-9,
          "the cubic is reproduced",
        );

      const quintic: IAutoMoviePiecewisePlanarCurveSource = {
        domain: { start: 0, end: 1 },
        knots,
        breaks: [],
        closed: false,
        evaluate: (t: number): Readonly<AutoMovieVector2Tuple> => [t, t ** 5],
        derivative: (
          t: number,
          order: 1 | 2 | 3 | 4 | 5,
        ): Readonly<AutoMovieVector2Tuple> => [
          order === 1 ? 1 : 0,
          [0, 5, 20, 60, 120, 120][order]! * t ** (5 - order),
        ],
      };
      const high: IAutoMovieCompactCurveApproximation.IResult = CompactApproximation.approximate(
        quintic,
        { ...options, degree: 5 },
      );
      assert.equal(high.pieces.length, 1, "one quintic piece");
      assert.equal(high.status, "complete", "quintic complete");
      assert.equal(
        CompactApproximation.approximate(quintic, { ...options, maximumPieces: 1 }).status,
        "refused",
        "a one-piece cubic cannot meet the tolerance",
      );
    },
  );
});
