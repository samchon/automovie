import type {
  IAutoMovieCubicBezierCurve64,
  IAutoMovieRecoveryAnalyticPublication,
  IAutoMovieRecoveryInputHashes,
} from "@automovie/interface";

import { recoveryPrismOracle as prism } from "../../../../../tooling/test-runner/src/support/recovery/recoveryPrismOracle";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { applyRecoveryAnalyticPublication } from "./applyRecoveryAnalyticPublication";

describe("applyRecoveryAnalyticPublication", (): void => {
  const hashes: IAutoMovieRecoveryInputHashes = { curveBundleSha256: "a".repeat(64), continuationSha256: "b".repeat(64) };
  /** The saved square at station 0 republished on a normalized phase, its controls unchanged. */
  function normalized(): IAutoMovieCubicBezierCurve64 {
    const [section] = prism.makeInput(false).loft.sections;
    const [loop] = section.loops;
    return { ...loop.curve, phaseUnit: "normalized", phaseIntervals: [0.25, 0.25, 0.25, 0.25] };
  }
  function publication(curve: IAutoMovieCubicBezierCurve64): IAutoMovieRecoveryAnalyticPublication {
    return { ...hashes, sourceCommit: "c".repeat(40), curveOverrides: [{ curve, dataUpperEstimateMm: 0.002 }], analyticDomains: [] };
  }

  test("replaces only the named saved curve and records its separate data estimate", (): void => {
    const bundle: prism.Input = prism.makeInput(false);
    const override: IAutoMovieCubicBezierCurve64 = normalized();
    const applied = applyRecoveryAnalyticPublication(bundle, publication(override), hashes);
    assert.equal(applied.loft.sections[0].loops[0].curve, override);
    assert.equal(applied.loft.sections[1].loops[0].curve, bundle.loft.sections[1].loops[0].curve);
    assert.deepEqual(applied.coefficientPublication, {
      sourceCommit: "c".repeat(40),
      originalReportsRetained: true,
      overrides: [{ curveName: "square.0", dataUpperEstimateMm: 0.002 }],
    });
    assert.deepEqual(applied.analyticDomains, []);
    assert.equal(applied.diagnostics.length, bundle.diagnostics.length + 1);
    // The saved bundle itself is not changed.
    assert.equal(bundle.coefficientPublication, undefined);
    assert.equal(bundle.loft.sections[0].loops[0].curve.phaseUnit, "mm");
  });

  test("refuses a publication bound to other inputs or applied twice", (): void => {
    const bundle: prism.Input = prism.makeInput(false);
    const once = applyRecoveryAnalyticPublication(bundle, publication(normalized()), hashes);
    for (const other of [
      { ...hashes, curveBundleSha256: "d".repeat(64) },
      { ...hashes, continuationSha256: "d".repeat(64) },
    ])
      assert.throws(() => applyRecoveryAnalyticPublication(bundle, publication(normalized()), other), /bind both exact original inputs/u);
    assert.throws(() => applyRecoveryAnalyticPublication(bundle, { ...publication(normalized()), sourceCommit: "main" }, hashes), /bind both exact original inputs/u);
    assert.throws(() => applyRecoveryAnalyticPublication(once, publication(normalized()), hashes), /bind both exact original inputs/u);
  });

  test("refuses unknown names, millimetre phases and broken endpoint authority", (): void => {
    const bundle: prism.Input = prism.makeInput(false);
    const curve: IAutoMovieCubicBezierCurve64 = normalized();
    const invalid: IAutoMovieCubicBezierCurve64[] = [
      { ...curve, name: "unknown" },
      { ...curve, phaseUnit: "mm" },
      { ...curve, phaseIntervals: [0.5, 0.5] },
    ];
    for (const row of invalid)
      assert.throws(() => applyRecoveryAnalyticPublication(bundle, publication(row), hashes), /unique millimetre cubics/u);
    const [first, ...rest] = curve.spans;
    const torn: IAutoMovieCubicBezierCurve64 = {
      ...curve,
      spans: [[first[0], first[1], first[2], [first[3][0] + 1, first[3][1], first[3][2]]], ...rest],
    };
    assert.throws(() => applyRecoveryAnalyticPublication(bundle, publication(torn), hashes), /exact C0 endpoint authority/u);
  });
});
