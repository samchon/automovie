import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireRecoveryValue } from "../test/requireRecoveryValue";
import type { IRecoveryPhotoBudget } from "./IRecoveryPhotoBudget";
import type { IRecoveryPhotoRatio } from "./IRecoveryPhotoRatio";
import type { IRecoveryPhotoRatioRow } from "./IRecoveryPhotoRatioRow";
import type { IRecoveryPhotoSensitivity } from "./IRecoveryPhotoSensitivity";
import { measureRecoveryPhotoRatio } from "./measureRecoveryPhotoRatio";

describe("measureRecoveryPhotoRatio", (): void => {
  const budget: IRecoveryPhotoBudget = {
    maxFaceSolves: 8,
    maxEntries: 16,
    maxSweeps: 64,
  };
  const ratio: IRecoveryPhotoRatio = {
    numerator: 0.4, reference: 1.6, increment: 0.01, referenceRadius: 0.1,
  };

  test("lifts an entry limit without a meaning and names it", (): void => {
    const result = measureRecoveryPhotoRatio(ratio, [], [], 1, { ...budget, maxEntries: 0 });
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ path }) => path), ["$input.budget.maxEntries"]);
    assert.deepEqual(result.value, requireRecoveryValue(measureRecoveryPhotoRatio(ratio, [], [], 1, budget)));
  });

  test("separates a ratio through a singular common scale and distance gauge", (): void => {
    // At f = 1200 px, d = 4 m the two spans are 120 and 480 px.
    // The quotient gradient in image coordinates is (1,-1/4)/480.
    // A change of 0.01 therefore needs at least 4.8 / ‖(1,-1/4)‖ px.
    for (const scale of [0.75, 1, 1.25, 1000])
      for (const sign of [-1, 1]) {
        const trial: IRecoveryPhotoRatio = {
          ...ratio,
          numerator: scale * ratio.numerator,
          reference: scale * ratio.reference,
          increment: sign * ratio.increment,
        };
        const design: IRecoveryPhotoRatioRow[] = [
          { source: "measurement", numerator: 300 / scale, reference: 0, nuisance: [-30 / scale] },
          { source: "measurement", numerator: 0, reference: 300 / scale, nuisance: [-120 / scale] },
        ];
        const result: IRecoveryPhotoSensitivity = requireRecoveryValue(
          measureRecoveryPhotoRatio(trial, design, [0.4 * scale], 4, budget),
        );
        assert.equal(result.nuisanceRank, 1);
        assert.equal(result.decision, "separated");
        const optimum: number = 4.8 / Math.hypot(1, 0.25);
        assert.ok(nclose(result.lowerBound, optimum, 1e-12));
        assert.ok(nclose(result.upperBound, optimum, 1e-12));
        // Without the second span, a permitted reference change alone
        // can absorb the edit. The camera may remain fixed.
        const single: IRecoveryPhotoSensitivity = requireRecoveryValue(
          measureRecoveryPhotoRatio(trial, [{ ...design[0]!, nuisance: [] }], [], 1, budget),
        );
        assert.equal(single.decision, "within-threshold");
        assert.ok(nclose(single.compensation[0]!, -sign * 0.04, 1e-12));
      }
  });

  test("preserves coupled derivatives and removes one-sided reference evidence", (): void => {
    // A direct quotient observation has zero common-scale response.
    const direct: IRecoveryPhotoRatioRow = { source: "measurement", numerator: 625, reference: -156.25, nuisance: [] };
    const result: IRecoveryPhotoSensitivity = requireRecoveryValue(
      measureRecoveryPhotoRatio(ratio, [direct], [], 9, budget),
    );
    assert.equal(result.nuisanceRank, 0);
    assert.ok(nclose(result.lowerBound, 10, 1e-12));
    const hidden: IRecoveryPhotoSensitivity = requireRecoveryValue(measureRecoveryPhotoRatio(ratio, [
      { source: "measurement", numerator: 300, reference: 0, nuisance: [] },
      { source: "bound", numerator: 0, reference: 300, nuisance: [] },
    ], [], 1, budget));
    assert.equal(hidden.decision, "within-threshold");
  });

  test("refuses a missing or numerically degenerate reference before assigning evidence", (): void => {
    for (const reference of [0, -1, Number.MIN_VALUE]) {
      const result: ReturnType<typeof measureRecoveryPhotoRatio> =
        measureRecoveryPhotoRatio({ ...ratio, reference }, [], [], 1, budget);
      assert.ok(!result.success);
      assert.equal(result.errors[0]!.path, "$input.ratio");
    }
    for (const change of [{ increment: 0 }, { increment: Number.MIN_VALUE }, { referenceRadius: 1 }, { increment: -0.24 }])
      assert.ok(!measureRecoveryPhotoRatio({ ...ratio, ...change }, [], [], 1, budget).success);
  });
});
