import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieCompactCurveApproximation,
  IAutoMoviePiecewisePlanarCurveSource,
} from "@automovie/interface";

import { measureRecoveryConicDistance } from "../conic-approximation/measureRecoveryConicDistance";
import { approximateRecoveryCompactCurve } from "./approximateRecoveryCompactCurve";
import { evaluateRecoveryCompactCurve } from "./evaluateRecoveryCompactCurve";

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
    degree: 3,
    evaluate: (t: number): Readonly<AutoMovieVector2Tuple> => {
      const y: number = t * t + 0.1 * t ** 3;
      return [250 + 3 * t + 2 * y, -400 - t + 4 * y];
    },
    derivative: (t: number, order: 1 | 2 | 3 | 4 | 5): Readonly<AutoMovieVector2Tuple> => {
      const y: number = order === 1 ? 2 * t + 0.3 * t * t : order === 2 ? 2 + 0.6 * t : order === 3 ? 0.6 : 0;
      return [3 * (order === 1 ? 1 : 0) + 2 * y, -(order === 1 ? 1 : 0) + 4 * y];
    },
  };

  test("admits only interior observation knots", (): void => {
    for (const settings of [
      { curve: { ...cubic, knots: [0] }, limits: options },
      { curve: { ...cubic, knots: [1] }, limits: options },
    ]) {
      const result: IAutoMovieCompactCurveApproximation.IResult =
        approximateRecoveryCompactCurve(settings.curve, settings.limits);
      assert.equal(result.queries, 0);
      assert.equal(result.status, "refused");
    }
  });

  test("fits with an assumed budget where the stated one has no meaning", (): void => {
    const { diagnostics, ...sound } = approximateRecoveryCompactCurve(cubic, options);
    assert.equal(sound.status, "complete");
    for (const [name, stated] of [["maximumQueries", -1], ["maximumQueries", 0], ["maximumQueries", 1.5], ["maximumPieces", 0], ["maximumDepth", 53]] as const) {
      const { diagnostics: told, ...settled } = approximateRecoveryCompactCurve(cubic, { ...options, [name]: stated });
      assert.deepEqual(settled, sound, name);
      assert.ok(told[0]!.startsWith(`$options.${name} is ${stated}.`), told[0]);
      assert.deepEqual(told.slice(1), diagnostics);
    }
  });

  /** The quintic y = x^5 over x in [0, 1]. */
  const quintic: IAutoMoviePiecewisePlanarCurveSource = {
    domain: { start: 0, end: 1 },
    knots,
    breaks: [],
    closed: false,
    degree: 5,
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
    assert.ok(fitted.errorBoundMm !== null && fitted.errorBoundMm < 1e-9);
    for (let i: number = 0; i <= 137; ++i)
      assert.ok(
        measureRecoveryConicDistance(evaluateRecoveryCompactCurve(fitted.pieces[0]!, i / 137), cubic.evaluate(i / 137)) < 1e-9,
        `the cubic is reproduced at ${i / 137}`,
      );
  });

  test("fits two different cubics within two pieces at an off-center source knot", (): void => {
    checkJoin(1, [1]);
    checkJoin(2, [2]);
  });

  test("keeps a centered join with redundant knots on either side", (): void => {
    checkJoin(1.5, [0.25, 1.5, 2, 2.25, 2.5]);
    checkJoin(1.5, [0.5, 0.75, 1, 1.5, 2.75]);
  });

  function checkJoin(join: number, observations: number[]): void {
    // The first span is a line. On the second, y = (t - join)³.
    const source: IAutoMoviePiecewisePlanarCurveSource = {
      ...cubic, domain: { start: 0, end: 3 }, knots: observations,
      evaluate: (t: number): AutoMovieVector2Tuple => {
        const u: number = Math.max(0, t - join);
        return [t, u * u * u];
      },
      derivative: (t: number, order: 1 | 2 | 3 | 4 | 5, side?: "left" | "right"): AutoMovieVector2Tuple => {
        const u: number = t - join;
        return [
          order === 1 ? 1 : 0,
          u < 0 || (u === 0 && side === "left") ? 0 : [0, 3 * u * u, 6 * u, 6, 0, 0][order]!,
        ];
      },
    };
    const fit: IAutoMovieCompactCurveApproximation.IResult =
      approximateRecoveryCompactCurve(source, { ...options, maximumPieces: 2, maximumDepth: 1 });
    assert.equal(fit.status, "complete");
    assert.ok(fit.errorBoundMm !== null && fit.errorBoundMm <= options.toleranceMm);
    assert.equal(fit.pieces.length, 2);
    assert.deepEqual(fit.pieces.map((piece) => piece.domain), [[0, join], [join, 3]]);
    for (const piece of fit.pieces)
      for (let i: number = 0; i <= 17; i++) {
        const t: number = piece.domain[0] + (piece.domain[1] - piece.domain[0]) * (i / 17);
        assert.ok(measureRecoveryConicDistance(
          source.evaluate(t), evaluateRecoveryCompactCurve(piece, i / 17),
        ) <= options.toleranceMm);
      }
  }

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

  test("takes the lowest degree of a range that meets the tolerance", (): void => {
    const fitted: IAutoMovieCompactCurveApproximation.IResult =
      approximateRecoveryCompactCurve(quintic, { ...options, maximumPieces: 1, degree: { minimum: 3, maximum: 7 } });
    assert.equal(fitted.pieces.length, 1);
    const [piece] = fitted.pieces;
    assert.ok(piece?.kind === "polynomial");
    assert.equal(piece.degree, 5);
    for (const degree of [2, 3.5, { minimum: 5, maximum: 4 }])
      assert.equal(approximateRecoveryCompactCurve(quintic, { ...options, degree }).status, "refused");
  });

  /** A straight run with one narrow cubic bump, far from any even division. */
  function bump(degree?: number): IAutoMoviePiecewisePlanarCurveSource {
    const start: number = 0.3101,
      half: number = 0.0004;
    /** The cubic step 3u^2 - 2u^3 up and down again, with its derivatives. */
    function height(t: number, order: number): number {
      const rising: boolean = t < start + half;
      const u: number = rising ? (t - start) / half : (start + 2 * half - t) / half;
      if (u <= 0) return 0;
      const jets: number[] = [3 * u * u - 2 * u ** 3, 6 * u - 6 * u * u, 6 - 12 * u, -12, 0, 0];
      return jets[order]! * ((rising ? 1 : -1) / half) ** order;
    }
    return {
      domain: { start: 0, end: 1 },
      knots: degree === undefined ? [] : [start, start + half, start + 2 * half],
      breaks: [],
      closed: false,
      degree,
      evaluate: (t: number): Readonly<AutoMovieVector2Tuple> => [1000 * t, height(t, 0)],
      derivative: (t: number, order: 1 | 2 | 3 | 4 | 5, side?: "left" | "right"): Readonly<AutoMovieVector2Tuple> => [
        order === 1 ? 1000 : 0,
        // One-sided values at the ends of the bump and at its top.
        height(side === "left" ? t - 1e-15 : t, order),
      ],
    };
  }

  test("keeps a bump that no even sampling meets and bounds the error everywhere", (): void => {
    const toleranceMm: number = 0.05;
    const source: IAutoMoviePiecewisePlanarCurveSource = bump(3);
    const fitted: IAutoMovieCompactCurveApproximation.IResult = approximateRecoveryCompactCurve(source, { ...options, toleranceMm, maximumDepth: 20 });
    assert.equal(fitted.status, "complete");
    assert.ok(fitted.errorBoundMm !== null && fitted.errorBoundMm <= toleranceMm);
    let largest: number = 0;
    for (const piece of fitted.pieces)
      for (let i: number = 0; i <= 2000; ++i) {
        const t: number = piece.domain[0] + ((piece.domain[1] - piece.domain[0]) * i) / 2000;
        largest = Math.max(largest, measureRecoveryConicDistance(source.evaluate(t), evaluateRecoveryCompactCurve(piece, i / 2000)));
      }
    assert.ok(largest <= fitted.errorBoundMm + 1e-9, `${largest} above ${fitted.errorBoundMm}`);
  });

  test("states no proven bound for a source without a degree", (): void => {
    const wave: IAutoMoviePiecewisePlanarCurveSource = {
      domain: { start: 0, end: 3 },
      knots: [],
      breaks: [],
      closed: false,
      evaluate: (t: number): Readonly<AutoMovieVector2Tuple> => [40 * t, 10 * Math.sin(t)],
      derivative: (t: number, order: 1 | 2 | 3 | 4 | 5): Readonly<AutoMovieVector2Tuple> => [
        order === 1 ? 40 : 0,
        10 * Math.sin(t + (order * Math.PI) / 2),
      ],
    };
    for (const conics of [false, true]) {
      const fitted: IAutoMovieCompactCurveApproximation.IResult = approximateRecoveryCompactCurve(wave, { ...options, toleranceMm: 0.01, conics });
      assert.equal(fitted.status, "complete");
      assert.equal(fitted.errorBoundMm, null);
      assert.ok(fitted.maximumSampleErrorMm <= 0.01);
    }
  });

  test("reports the boundary knot before sampling even with a replaced query budget", (): void => {
    for (const boundary of [cubic.domain.start, cubic.domain.end]) {
      const refusal: IAutoMovieCompactCurveApproximation.IResult = approximateRecoveryCompactCurve({ ...cubic, knots: [boundary] }, { ...options, maximumQueries: 0 });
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
