import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireRecoveryValue } from "../test/requireRecoveryValue";
import type { IRecoveryPhotoBudget } from "./IRecoveryPhotoBudget";
import type { IRecoveryPhotoRow } from "./IRecoveryPhotoRow";
import type { IRecoveryPhotoSensitivity } from "./IRecoveryPhotoSensitivity";
import { measureRecoveryPhotoSensitivity } from "./measureRecoveryPhotoSensitivity";

describe("measureRecoveryPhotoSensitivity", (): void => {
  const budget: IRecoveryPhotoBudget = {
    maxFaceSolves: 16,
    maxEntries: 64,
    maxSweeps: 64,
  };
  function measure(
    rows: readonly IRecoveryPhotoRow[],
    radii: readonly (number | null)[],
    threshold: number | null,
  ): IRecoveryPhotoSensitivity {
    return requireRecoveryValue(measureRecoveryPhotoSensitivity(rows, radii, threshold, budget));
  }

  test("leaves exact threshold equality unresolved when outward endpoints straddle it", (): void => {
    const rows: IRecoveryPhotoRow[] = [
      { source: "measurement", target: 3, nuisance: [] },
      { source: "measurement", target: 4, nuisance: [] },
    ];
    const result: IRecoveryPhotoSensitivity = measure(rows, [], 5);
    assert.ok(result.lowerBound < 5 && result.upperBound > 5);
    assert.equal(result.decision, "inconclusive");
    assert.equal(measure(rows, [], 4.99).decision, "separated");
    assert.equal(measure(rows, [], 5.01).decision, "within-threshold");
  });

  test("keeps the target in physical units through duplicate, invisible and rescaled directions", (): void => {
    // The first and third observations always move together under
    // nuisance changes. Their difference divided by √2 survives.
    for (const scale of [1, 1e-3, 1e3, 1e-100, 1e100]) {
      const rows: IRecoveryPhotoRow[] = [
        { source: "measurement", target: 2, nuisance: [1, scale, 2, 0] },
        { source: "measurement", target: 1, nuisance: [1, 2 * scale, 3, 0] },
        { source: "measurement", target: 1, nuisance: [1, scale, 2, 0] },
      ];
      for (const reverse of [false, true]) {
        const input: IRecoveryPhotoRow[] = reverse
          ? rows.map((row: IRecoveryPhotoRow): IRecoveryPhotoRow => ({ ...row, nuisance: [...row.nuisance].reverse() }))
          : rows;
        const radii: (number | null)[] = [1, 1 / scale, 1, null];
        if (reverse) radii.reverse();
        const result: IRecoveryPhotoSensitivity = measure(input, radii, 0.7);
        assert.equal(result.nuisanceRank, 2);
        // Allow ten Jacobi correlation tolerances for the three-row
        // projections and the outward interval operations.
        const tolerance: number = 10 * 64 * Number.EPSILON;
        assert.ok(nclose(result.unconstrainedResidual, Math.SQRT1_2, tolerance));
        // In physical units the constrained minimizer is (-1, 1, -12/17).
        // The remaining vector (10,-2,-7)/17 has zero derivative along
        // the third column and inward derivatives ≥ 0 on the first two.
        const constrained: number = 3 / Math.sqrt(17);
        assert.ok(nclose(result.lowerBound, constrained, tolerance));
        assert.ok(nclose(result.upperBound, constrained, tolerance));
        assert.equal(result.decision, "separated");
        assert.equal(measure(input, radii, 0.71).decision, "separated");
        assert.equal(measure(input, radii, 0.73).decision, "within-threshold");
      }
    }
  });

  test("prevents a discarded near-null direction from manufacturing evidence", (): void => {
    // Subtract the two columns with coefficients ±2^52. They can
    // reproduce the full second row despite falling below rank cutoff.
    const rows: IRecoveryPhotoRow[] = [
      { source: "measurement", target: 0, nuisance: [1, 1] },
      { source: "measurement", target: 1, nuisance: [0, Number.EPSILON] },
    ];
    const result: IRecoveryPhotoSensitivity = measure(rows, [2 ** 52, 2 ** 52], 0.5);
    assert.equal(result.nuisanceRank, 1);
    assert.ok(result.unconstrainedResidual > 0.99);
    assert.equal(result.lowerBound, 0);
    // The discarded direction still supplies a testable feasible witness.
    for (const radius of [2 ** 52, null, Infinity]) {
      const exact: IRecoveryPhotoSensitivity = measure(rows, [radius, radius], 0.5);
      assert.equal(exact.decision, "within-threshold");
      assert.equal(exact.upperBound, 0);
      assert.equal(exact.compensation[0], 2 ** 52);
      assert.equal(exact.compensation[1], -(2 ** 52));
    }
  });

  test("retains an exactly orthogonal contrast for large and unbounded nuisance ranges", (): void => {
    // (3,-1) is orthogonal to both (1,3) and its double. Normalizing
    // by sqrt(10) before the dot product loses that identity.
    for (const radius of [1e10, 1e13, 1e16, Infinity, null]) {
      const rows: IRecoveryPhotoRow[] = [
        { source: "measurement", target: 3, nuisance: [1, 2] },
        { source: "measurement", target: -1, nuisance: [3, 6] },
      ];
      const result: IRecoveryPhotoSensitivity = measure(rows, [radius, radius], 3);
      assert.equal(result.nuisanceRank, 1);
      assert.equal(result.decision, "separated");
      assert.ok(nclose(result.lowerBound, Math.sqrt(10), 1e-12));
      assert.ok(nclose(result.upperBound, Math.sqrt(10), 1e-12));
    }
  });

  test("distinguishes an unrepresentable unbounded step from a tight finite box", (): void => {
    // Even MAX_VALUE times this column cannot absorb one unit.
    const rows: IRecoveryPhotoRow[] = [{ source: "measurement", target: 1, nuisance: [1e-320] }];
    assert.equal(measure(rows, [null], 0.5).decision, "unbounded-direction");
    assert.equal(measure(rows, [Infinity], 0.5).decision, "unbounded-direction");
    assert.equal(measure(rows, [0.01], 0.5).decision, "separated");
  });

  test("terminates on a degenerate face, assumes a work limit and reads a nonpositive scale as unknown", (): void => {
    const row: IRecoveryPhotoRow = { source: "measurement", target: 1.5, nuisance: [1, 1, 1] };
    const radii: number[] = [0.2, 1, 1];
    const result: IRecoveryPhotoSensitivity = measure([row], radii, 0.5);
    assert.equal(result.decision, "within-threshold");
    assert.ok(result.faceSolves <= 2);
    for (const invalid of [0, -1]) {
      const cases: readonly [ReturnType<typeof measureRecoveryPhotoSensitivity>, string, IRecoveryPhotoSensitivity][] = [
        [measureRecoveryPhotoSensitivity([row], radii, 0.5, { ...budget, maxFaceSolves: invalid }), "$input.budget.maxFaceSolves", result],
        [measureRecoveryPhotoSensitivity([row], radii, invalid, budget), "$input.threshold", measure([row], radii, null)],
        [measureRecoveryPhotoSensitivity([row], [0.2, invalid, 1], 0.5, budget), "$input.radii.1", measure([row], [0.2, null, 1], 0.5)],
      ];
      for (const [settled, path, meant] of cases) {
        assert.ok(!settled.success, path);
        assert.deepEqual(settled.errors.map((finding) => finding.path), [path]);
        assert.deepEqual(settled.value, meant, path);
      }
    }
  });

  test("distinguishes weak response from normalized design quality", (): void => {
    const rows: IRecoveryPhotoRow[] = [
      { source: "measurement", target: 1, nuisance: [1] },
      { source: "measurement", target: 1e-6, nuisance: [0] },
    ];
    const result: IRecoveryPhotoSensitivity = measure(rows, [1], 1);
    assert.ok(nclose(result.unconstrainedResidual, 1e-6, Number.EPSILON));
    assert.notEqual(result.decision, "separated");
    assert.equal(measure(rows, [1], 5e-7).decision, "separated");
    assert.equal(measure(rows, [1], null).decision, "unknown-precision");
  });

  test("ignores active clothing bounds, priors and damping even without nuisance parameters", (): void => {
    const auxiliary: IRecoveryPhotoRow[] = [
      { source: "bound", target: 1e6, nuisance: [] },
      { source: "prior", target: 1e6, nuisance: [] },
      { source: "damping", target: 1e6, nuisance: [] },
    ];
    assert.equal(measure(auxiliary, [], 1).decision, "no-measurements");
    const rows: IRecoveryPhotoRow[] = [
      ...auxiliary,
      { source: "measurement", target: 3, nuisance: [] },
      { source: "measurement", target: 4, nuisance: [] },
    ];
    const result: IRecoveryPhotoSensitivity = measure(rows, [], 5);
    assert.equal(result.measurements, 2);
    assert.notEqual(result.decision, "separated");
    assert.equal(measure(rows, [], 4.99).decision, "separated");
  });

  test("encloses the independently clipped one-coordinate optimum on both sides of the threshold", (): void => {
    // In two dimensions the free distance is parallelogram area divided
    // by base length. Outside the interval use the nearer endpoint.
    for (let a: number = -2; a <= 2; a++)
      for (let b: number = -2; b <= 2; b++)
        for (let c: number = -2; c <= 2; c++)
          for (let d: number = -2; d <= 2; d++) {
            const rows: IRecoveryPhotoRow[] = [
              { source: "measurement", target: a, nuisance: [b] },
              { source: "measurement", target: c, nuisance: [d] },
            ];
            const squared: number = b * b + d * d;
            const expected: number = squared === 0
              ? Math.hypot(a, c)
              : Math.abs(a * b + c * d) <= squared
                ? Math.abs(a * d - b * c) / Math.sqrt(squared)
                : Math.min(Math.hypot(a - b, c - d), Math.hypot(a + b, c + d));
            const result: IRecoveryPhotoSensitivity = measure(rows, [1], 1);
            // At most one face change. Allow 128 ulps at the largest
            // four-unit endpoint scale for projection and enclosures.
            const tolerance: number = 128 * Number.EPSILON * 4;
            assert.ok(nclose(result.lowerBound, expected, tolerance));
            assert.ok(nclose(result.upperBound, expected, tolerance));
            assert.ok(result.lowerBound <= result.upperBound);
            if (expected < 1 - tolerance) assert.equal(result.decision, "within-threshold");
            if (expected > 1 + tolerance) assert.equal(result.decision, "separated");
          }
  });

  test("refits section height after the depth bound blocks complete compensation", (): void => {
    // A 360 mm chord at 3.5 m needs 3.5 / 36 m of depth change
    // to cancel a 10 mm breadth change. Only 25 mm are available.
    const rows: IRecoveryPhotoRow[] = [];
    const scale: number = 1200 / 3.5;
    for (const sign of [-1, 1]) {
      rows.push({ source: "measurement", target: sign * 0.005 * scale, nuisance: [0, -sign * 0.18 * scale / 3.5] });
      rows.push({ source: "measurement", target: 0, nuisance: [scale, 0.4 * scale / 3.5] });
    }
    const result: IRecoveryPhotoSensitivity = measure(rows, [0.025, 0.025], 1);
    assert.equal(result.decision, "separated");
    assert.ok(nclose(result.unconstrainedResidual, 0, 1e-12));
    const expected: number = Math.SQRT2 * scale * (0.005 - 0.18 * 0.025 / 3.5);
    assert.ok(nclose(result.lowerBound, expected, 1e-12));
    assert.ok(nclose(result.upperBound, expected, 1e-12));
    assert.ok(nclose(result.compensation[1]!, 0.025, Number.EPSILON));
    assert.equal(measure(rows, [0.025, 0.1], 1).decision, "within-threshold");
    const stopped: IRecoveryPhotoSensitivity = requireRecoveryValue(
      measureRecoveryPhotoSensitivity(rows, [0.025, 0.025], 1.801, { ...budget, maxFaceSolves: 1 }),
    );
    assert.ok(stopped.faceSolves === 1 && stopped.lowerBound <= expected && stopped.upperBound >= expected);
  });

  test("releases a bound that blocks the first step but fails the optimality sign", (): void => {
    const rows: IRecoveryPhotoRow[] = [
      { source: "measurement", target: 4, nuisance: [-5, -5] },
      { source: "measurement", target: 7, nuisance: [0, 1] },
      { source: "measurement", target: 8, nuisance: [6, 8] },
    ];
    // The free solution (1203,-1067)/161 hits x = 1 first. At y = -1
    // the residual squared is 117 - 90 x + 61 x², minimized at 45/61.
    // Its derivative along increasing y is positive there.
    const expected: number = Math.sqrt(117 - 45 ** 2 / 61);
    const result: IRecoveryPhotoSensitivity = measure(rows, [1, 1], expected);
    assert.ok(nclose(result.compensation[0]!, 45 / 61, 1e-12));
    assert.ok(nclose(result.lowerBound, expected, 1e-12));
    assert.ok(nclose(result.upperBound, expected, 1e-12));
    assert.equal(result.decision, "inconclusive");
    const stopped: IRecoveryPhotoSensitivity = requireRecoveryValue(
      measureRecoveryPhotoSensitivity(rows, [1, 1], expected, { ...budget, maxFaceSolves: 1 }),
    );
    assert.equal(stopped.decision, "work-limit");
    assert.ok(stopped.lowerBound < expected && stopped.upperBound > expected);
  });

  test("reports storage, sweep and arithmetic failures without publishing a partial signal", (): void => {
    const rows: IRecoveryPhotoRow[] = [
      { source: "measurement", target: 1, nuisance: [1, 1] },
      { source: "measurement", target: 2, nuisance: [0, 1] },
    ];
    for (const limit of [{ ...budget, maxEntries: 3 }, { ...budget, maxSweeps: 1 }]) {
      const result: ReturnType<typeof measureRecoveryPhotoSensitivity> = measureRecoveryPhotoSensitivity(rows, [1, 1], 1, limit);
      assert.ok(!result.success);
      assert.equal(result.value, null);
      assert.equal(result.errors[0]!.kind, limit.maxEntries === 3 ? "camera-budget" : "undecided");
    }
    // One maximum finite observation fits. The Euclidean norm of two
    // independent observations of this magnitude exceeds binary64.
    const largest: IRecoveryPhotoRow = { source: "measurement", target: Number.MAX_VALUE, nuisance: [] };
    assert.equal(measure([largest], [], 1).decision, "separated");
    const overflow: ReturnType<typeof measureRecoveryPhotoSensitivity> =
      measureRecoveryPhotoSensitivity([largest, largest], [], 1, budget);
    assert.ok(!overflow.success);
    assert.equal(overflow.value, null);
    const finding: (typeof overflow.errors)[number] = overflow.errors[0]!;
    assert.ok(finding.kind === "undecided" && finding.value.termination === "nonfinite");
  });
});
