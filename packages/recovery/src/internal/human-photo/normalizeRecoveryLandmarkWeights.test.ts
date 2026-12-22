import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { normalizeRecoveryLandmarkWeights } from "./normalizeRecoveryLandmarkWeights";

describe("normalizeRecoveryLandmarkWeights", (): void => {
  test("preserves exact relative weights under uniform detector scaling and scales by 1 / D_bbox^2", (): void => {
    const points2d: Float64Array = new Float64Array([10, 20, 110, 20, 10, 120, 110, 120]);
    const weights: Float64Array = new Float64Array([1, 4, 16, 64]);
    const base = normalizeRecoveryLandmarkWeights({ points2d, weights });
    assert.ok(base.success);
    assert.equal(base.value.validCount, 4);
    assert.equal(base.value.diagSq, 20_000);
    assert.equal(base.value.degenerate, false);

    // Uniform rescaling of detector weights by 1e6 leaves normalized weights invariant.
    const rescaled = normalizeRecoveryLandmarkWeights({
      points2d,
      weights: Float64Array.from(weights, (w: number): number => w * 1e6),
    });
    assert.ok(rescaled.success);
    for (let i: number = 0; i < weights.length; ++i)
      assert.ok(Math.abs(base.value.normalized[i]! - rescaled.value.normalized[i]!) <= 1e-12);

    // Doubling image resolution reduces normalized weights by 4x (1 / D_bbox^2).
    const doubled = normalizeRecoveryLandmarkWeights({
      points2d: Float64Array.from(points2d, (v: number): number => v * 2),
      weights,
    });
    assert.ok(doubled.success);
    for (let i: number = 0; i < weights.length; ++i)
      assert.ok(Math.abs(doubled.value.normalized[i]! * 4 - base.value.normalized[i]!) <= 1e-12);
  });

  test("handles even-count medians near float64 max without overflow and excludes float32 subnormals", (): void => {
    const points2d: Float64Array = new Float64Array([0, 0, 100, 0, 0, 100, 100, 100]);
    const big: number = 1e308;
    const weights: Float64Array = new Float64Array([big, big, 1e-40, 0]);
    const result = normalizeRecoveryLandmarkWeights({ points2d, weights });
    assert.ok(result.success);
    assert.equal(result.value.validCount, 2);
    assert.equal(result.value.normalized[2], 0);
    assert.equal(result.value.normalized[3], 0);
    // Only the two valid points (0, 0) and (100, 0) define diagSq = 10_000; targetScale = 25_000 => 2.5.
    assert.ok(Math.abs(result.value.normalized[0]! - 2.5) <= 1e-12);
    assert.ok(Math.abs(result.value.normalized[1]! - 2.5) <= 1e-12);
  });

  test("reports undecided with zero weights on degenerate bounding boxes or empty valid sets", (): void => {
    const collapsed = normalizeRecoveryLandmarkWeights({
      points2d: new Float64Array([50, 50, 50, 50]),
      weights: new Float64Array([1, 2]),
    });
    assert.ok(!collapsed.success);
    assert.equal(collapsed.value.degenerate, true);
    assert.deepEqual([...collapsed.value.normalized], [0, 0]);
    assert.equal(collapsed.errors[0]?.kind, "undecided");
    assert.equal(collapsed.errors[0]?.value.termination, "singular");

    const empty = normalizeRecoveryLandmarkWeights({
      points2d: new Float64Array([0, 0, 10, 10]),
      weights: new Float64Array([0, 1e-45]),
    });
    assert.ok(!empty.success);
    assert.equal(empty.value.validCount, 0);
    assert.equal(empty.errors[0]?.kind, "undecided");
    assert.equal(empty.errors[0]?.value.termination, "missingEvidence");
  });
});
