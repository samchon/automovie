import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieCompactCurveApproximation,
  IAutoMoviePiecewisePlanarCurveSource,
} from "@automovie/interface";

import { approximateRecoveryCompactCurve } from "./approximateRecoveryCompactCurve";
import { validateRecoveryCompactApproximation } from "./validateRecoveryCompactApproximation";

describe("validateRecoveryCompactApproximation", (): void => {
  const options: IAutoMovieCompactCurveApproximation.IOptions = {
    toleranceMm: 1e-5, degree: "mixed", maximumPieces: 128, maximumDepth: 20, maximumQueries: 100000,
  };
  const line: IAutoMoviePiecewisePlanarCurveSource = {
    domain: { start: 0, end: 2 },
    breaks: [1],
    knots: [0.5],
    closed: false,
    evaluate: (t: number): Readonly<AutoMovieVector2Tuple> => [t, 2 * t + 3],
    derivative: (_t: number, order: 1 | 2 | 3 | 4 | 5): Readonly<AutoMovieVector2Tuple> => (order === 1 ? [1, 2] : [0, 0]),
  };

  test("admits an increasing chart with an interior break and the 52-bit depth limit", (): void => {
    assert.deepEqual(validateRecoveryCompactApproximation(line, options), []);
    assert.deepEqual(validateRecoveryCompactApproximation(line, { ...options, maximumDepth: 52 }), []);
  });

  test("refuses degenerate charts and nonintegral work controls before querying the source", (): void => {
    const faults: string[] = validateRecoveryCompactApproximation(
      { ...line, domain: { start: 2, end: 1 }, breaks: [3], knots: [] },
      { ...options, toleranceMm: -1, maximumPieces: 1.5, maximumDepth: 0 },
    );
    assert.equal(faults.length, 4);
    for (const [i, field] of [/domain/iu, /break/iu, /tolerance/iu, /budget/iu].entries())
      assert.match(faults[i]!, field);
    for (const value of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
      assert.ok(validateRecoveryCompactApproximation(line, { ...options, maximumPieces: value }).length);
      assert.ok(validateRecoveryCompactApproximation(line, { ...options, maximumDepth: value }).length);
      assert.ok(validateRecoveryCompactApproximation(line, { ...options, maximumQueries: value }).length);
    }
  });

  test("discards fitted prefixes if a subsequent source position overflows", (): void => {
    const broken: IAutoMoviePiecewisePlanarCurveSource = {
      ...line,
      evaluate: (t: number): AutoMovieVector2Tuple => [t, t > 1 ? Infinity : 2 * t + 3],
    };
    const result: IAutoMovieCompactCurveApproximation.IResult =
      approximateRecoveryCompactCurve(broken, { ...options, maximumDepth: 2 });
    assert.equal(result.status, "refused");
    assert.equal(result.pieces.length, 0);
    assert.ok(result.diagnostics.some((message: string): boolean => /finite/iu.test(message)));
  });

  test("names every violated chart and budget condition", (): void => {
    const budget: string = "Budgets must be at least one; maximumDepth must not exceed binary64's 52-bit subdivision precision.";
    const outside: string = "Every supplied break must lie strictly inside the source domain.";
    const cases: readonly [IAutoMoviePiecewisePlanarCurveSource, IAutoMovieCompactCurveApproximation.IOptions, string[]][] = [
      [{ ...line, domain: { start: 2, end: 2 }, knots: [] }, options, ["Source domain must be strictly increasing.", outside]],
      [{ ...line, breaks: [2] }, options, [outside]],
      [{ ...line, breaks: [0] }, options, [outside]],
      [{ ...line, knots: [0] }, options, ["Source observation knots must lie strictly inside the domain."]],
      [line, { ...options, toleranceMm: 0 }, ["toleranceMm must be positive."]],
      [line, { ...options, maximumPieces: 0 }, [budget]],
      [line, { ...options, maximumDepth: 0 }, [budget]],
      [line, { ...options, maximumDepth: 53 }, [budget]],
      [line, { ...options, maximumQueries: 0 }, ["A query budget of at least one is required."]],
    ];
    for (const [curve, limits, errors] of cases)
      assert.deepEqual(validateRecoveryCompactApproximation(curve, limits), errors, JSON.stringify([curve.domain, curve.breaks, limits]));
  });
});
