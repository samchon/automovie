import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieCompactCurveApproximation,
  IAutoMoviePiecewisePlanarCurveSource,
} from "@automovie/interface";

import { approximateRecoveryCompactCurve } from "./approximateRecoveryCompactCurve";
import { evaluateRecoveryCompactCurve } from "./evaluateRecoveryCompactCurve";
import { measureRecoveryPlanarDistance } from "./measureRecoveryPlanarDistance";

describe("approximateRecoveryCompactCurve", (): void => {
  const options: IAutoMovieCompactCurveApproximation.IOptions = {
    toleranceMm: 1e-4,
    degree: 3,
    maximumPieces: 128,
    maximumDepth: 12,
    maximumQueries: 100000,
  };
  const knots: number[] = Array.from({ length: 15 }, (_v: unknown, i: number): number => (i + 1) / 16);

  /** A plane cubic in t, observed at sixteen source pieces. */
  const cubic: IAutoMoviePiecewisePlanarCurveSource = {
    domain: { start: 0, end: 1 },
    knots,
    breaks: [],
    closed: false,
    evaluate: (t: number): Readonly<AutoMovieVector2Tuple> => {
      const y: number = t * t + 0.1 * t ** 3;
      return [250 + 3 * t + 2 * y, -400 - t + 4 * y];
    },
    derivative: (t: number, order: 1 | 2 | 3 | 4 | 5): Readonly<AutoMovieVector2Tuple> => {
      const y: number = order === 1 ? 2 * t + 0.3 * t * t : order === 2 ? 2 + 0.6 * t : order === 3 ? 0.6 : 0;
      return [3 * (order === 1 ? 1 : 0) + 2 * y, -(order === 1 ? 1 : 0) + 4 * y];
    },
  };

  test("admits only interior observation knots and integral callback budgets", (): void => {
    for (const settings of [
      { curve: { ...cubic, knots: [0] }, limits: options },
      { curve: { ...cubic, knots: [1] }, limits: options },
      { curve: cubic, limits: { ...options, maximumQueries: 0 } },
      { curve: cubic, limits: { ...options, maximumQueries: 1.5 } },
    ]) {
      const result: IAutoMovieCompactCurveApproximation.IResult =
        approximateRecoveryCompactCurve(settings.curve, settings.limits);
      assert.equal(result.queries, 0);
      assert.equal(result.status, "refused");
    }
  });

  /** The quintic y = x^5 over x in [0, 1]. */
  const quintic: IAutoMoviePiecewisePlanarCurveSource = {
    domain: { start: 0, end: 1 },
    knots,
    breaks: [],
    closed: false,
    evaluate: (t: number): Readonly<AutoMovieVector2Tuple> => [t, t ** 5],
    derivative: (t: number, order: 1 | 2 | 3 | 4 | 5): Readonly<AutoMovieVector2Tuple> => [
      order === 1 ? 1 : 0,
      [0, 5, 20, 60, 120, 120][order]! * t ** (5 - order),
    ],
  };

  test("merges sixteen cubic source pieces into one piece that reproduces the cubic", (): void => {
    const fitted: IAutoMovieCompactCurveApproximation.IResult = approximateRecoveryCompactCurve(cubic, options);
    assert.equal(fitted.status, "complete");
    assert.equal(fitted.pieces.length, 1);
    assert.equal(fitted.certified, false);
    for (let i: number = 0; i <= 137; ++i)
      assert.ok(
        measureRecoveryPlanarDistance(evaluateRecoveryCompactCurve(fitted.pieces[0]!, i / 137), cubic.evaluate(i / 137)) < 1e-9,
        `the cubic is reproduced at ${i / 137}`,
      );
  });

  test("fits a quintic in one piece only when the degree budget admits it", (): void => {
    const high: IAutoMovieCompactCurveApproximation.IResult = approximateRecoveryCompactCurve(quintic, { ...options, degree: 5 });
    assert.equal(high.status, "complete");
    assert.equal(high.pieces.length, 1);
    assert.equal(
      approximateRecoveryCompactCurve(quintic, { ...options, maximumPieces: 1 }).status,
      "refused",
      "a one-piece cubic cannot meet the tolerance",
    );
  });

  test("a mixed budget stores each source at the lowest degree that qualifies", (): void => {
    for (const [curve, degree] of [[cubic, 3], [quintic, 5]] as const) {
      const fitted: IAutoMovieCompactCurveApproximation.IResult =
        approximateRecoveryCompactCurve(curve, { ...options, degree: "mixed", maximumPieces: 1 });
      assert.equal(fitted.status, "complete");
      assert.deepEqual(fitted.pieces.map((piece): number => piece.degree), [degree]);
    }
  });

  test("refuses invalid query budgets and boundary knots before sampling", (): void => {
    for (const maximumQueries of [0, -1]) {
      const refusal: IAutoMovieCompactCurveApproximation.IResult = approximateRecoveryCompactCurve(cubic, { ...options, maximumQueries });
      assert.equal(refusal.status, "refused");
      assert.equal(refusal.queries, 0);
      assert.ok(refusal.diagnostics.includes("A query budget of at least one is required."));
    }
    for (const boundary of [cubic.domain.start, cubic.domain.end]) {
      const refusal: IAutoMovieCompactCurveApproximation.IResult = approximateRecoveryCompactCurve({ ...cubic, knots: [boundary] }, options);
      assert.equal(refusal.status, "refused");
      assert.equal(refusal.queries, 0);
      assert.ok(refusal.diagnostics.includes("Source observation knots must lie strictly inside the domain."));
    }
  });

  test("keeps the source queries within the budget", (): void => {
    let calls: number = 0;
    const counted: IAutoMoviePiecewisePlanarCurveSource = {
      ...cubic,
      evaluate: (t: number): Readonly<AutoMovieVector2Tuple> => {
        ++calls;
        return cubic.evaluate(t);
      },
      derivative: (t: number, order: 1 | 2 | 3 | 4 | 5): Readonly<AutoMovieVector2Tuple> => {
        ++calls;
        return cubic.derivative(t, order);
      },
    };
    const limited: IAutoMovieCompactCurveApproximation.IResult = approximateRecoveryCompactCurve(counted, { ...options, maximumQueries: 5 });
    assert.ok(limited.queries <= 5);
    assert.equal(calls, limited.queries);
    assert.notEqual(limited.status, "complete");
  });
});
