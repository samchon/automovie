import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieVector2Tuple,
  IAutoMoviePlanarCurveSource,
} from "@automovie/interface";
import type { IAutoMovieConicApproximation } from "../contracts";

import { approximateRecoveryConicsAhn } from "./approximateRecoveryConicsAhn";
import { approximateRecoveryConicsGhosh } from "./approximateRecoveryConicsGhosh";
import { validateRecoveryConicApproximation } from "./validateRecoveryConicApproximation";

describe("validateRecoveryConicApproximation", (): void => {
  const options: IAutoMovieConicApproximation.IOptions = { toleranceMm: 1e-5, maximumArcs: 128, maximumDepth: 20 };
  const line: IAutoMoviePlanarCurveSource = {
    domain: { start: 0, end: 2 },
    breaks: [1],
    closed: false,
    evaluate: (t: number): Readonly<AutoMovieVector2Tuple> => [t, 2 * t + 3],
    derivative: (_t: number, order: 1 | 2 | 3 | 4 | 5): Readonly<AutoMovieVector2Tuple> => (order === 1 ? [1, 2] : [0, 0]),
  };

  test("admits an increasing chart with an interior break and the 52-bit depth limit", (): void => {
    assert.deepEqual(validateRecoveryConicApproximation(line, options), []);
    assert.deepEqual(validateRecoveryConicApproximation(line, { ...options, maximumDepth: 52 }), []);
  });

  test("refuses degenerate charts and nonintegral work controls before querying the source", (): void => {
    const faults: string[] = validateRecoveryConicApproximation(
      { ...line, domain: { start: 2, end: 1 }, breaks: [3] },
      { toleranceMm: -1, maximumArcs: 1.5, maximumDepth: 0 },
    );
    assert.equal(faults.length, 4);
    for (const [i, field] of [/domain/iu, /break/iu, /tolerance/iu, /budget/iu].entries())
      assert.match(faults[i]!, field);
    for (const value of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
      assert.ok(validateRecoveryConicApproximation(line, { ...options, maximumArcs: value }).length);
      assert.ok(validateRecoveryConicApproximation(line, { ...options, maximumDepth: value }).length);
    }
  });

  for (const fit of [approximateRecoveryConicsAhn, approximateRecoveryConicsGhosh])
    test(`${fit.name} discards fitted prefixes if a subsequent source position overflows`, (): void => {
      const broken: IAutoMoviePlanarCurveSource = {
        ...line,
        evaluate: (t: number): AutoMovieVector2Tuple => [t, t > 1 ? Infinity : 2 * t + 3],
      };
      const result: IAutoMovieConicApproximation.IResult = fit(broken, { ...options, maximumDepth: 2 });
      assert.ok(!result.success);
      assert.equal(result.value.coverage, "unavailable");
      assert.equal(result.value.arcs.length, 0);
      assert.ok(result.errors.some((error): boolean => /finite/iu.test(error.reason)));
    });

  test("names every violated chart and budget condition", (): void => {
    const cases: readonly [IAutoMoviePlanarCurveSource, IAutoMovieConicApproximation.IOptions, string[]][] = [
      [{ ...line, domain: { start: 2, end: 2 } }, options, ["Source domain must be strictly increasing.", "Every supplied break must lie strictly inside the source domain."]],
      [{ ...line, breaks: [2] }, options, ["Every supplied break must lie strictly inside the source domain."]],
      [{ ...line, breaks: [0] }, options, ["Every supplied break must lie strictly inside the source domain."]],
      [line, { ...options, toleranceMm: 0 }, ["toleranceMm must be positive."]],
      [line, { ...options, maximumArcs: 0 }, ["Budgets must be at least one; maximumDepth must not exceed binary64's 52-bit subdivision precision."]],
      [line, { ...options, maximumDepth: 0 }, ["Budgets must be at least one; maximumDepth must not exceed binary64's 52-bit subdivision precision."]],
      [line, { ...options, maximumDepth: 53 }, ["Budgets must be at least one; maximumDepth must not exceed binary64's 52-bit subdivision precision."]],
    ];
    for (const [curve, limits, errors] of cases)
      assert.deepEqual(validateRecoveryConicApproximation(curve, limits), errors, JSON.stringify([curve.domain, curve.breaks, limits]));
  });
});
