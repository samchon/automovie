import { AutoMovieGeometryBernsteinAlgebra64 } from "@automovie/geometry";
import type {
  AutoMovieCubicBezierControls3,
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { AutoMovieRecoveryCameraGeometry } from "../../geometry/AutoMovieRecoveryCameraGeometry";
import { decideRecoveryConicError } from "../compact-approximation/decideRecoveryConicError";
import { RECOVERY_LEAST_SQUARES_RULES } from "../least-squares/RECOVERY_LEAST_SQUARES_RULES";
import { factorRecoveryDesignStep } from "../least-squares/factorRecoveryDesignStep";
import { refineRecoveryLeastSquares } from "../least-squares/refineRecoveryLeastSquares";
import { locateRecoveryCubicPoint } from "../level-sections/locateRecoveryCubicPoint";
import { inscribeMetaball } from "../metaball-fitting/inscribeMetaball";
import { FISHEYE_PHOTO_LENS_MODEL } from "../photo-recovery/FISHEYE_PHOTO_LENS_MODEL";
import { scoreRecoveryCameraResiduals } from "./scoreRecoveryCameraResiduals";

describe("scoreRecoveryCameraResiduals", (): void => {
  test("an infinite cutoff retains only finite magnitudes in either getter order", () => {
    const score = AutoMovieRecoveryCameraGeometry.scoreCameraResiduals;
    for (const tailFirst of [false, true]) {
      const raw = [Infinity, -Infinity, Number.NaN, null, -0, -4, 4, 1, -2, 9];
      const result = score(raw, Infinity);
      raw.fill(99);
      assert.deepEqual(result.indices, [4, 5, 6, 7, 8, 9]);
      // Sorted magnitudes 0, 1, 2, 4, 4, 9.
      if (tailFirst) assert.equal(result.p90Px, 6.5);
      assert.equal(result.medianPx, 3);
      assert.equal(result.p90Px, 6.5);
    }
    assert.deepEqual(score([Infinity], Infinity), { indices: [], medianPx: null, p90Px: null });
    assert.deepEqual(score([-1, 1 + Number.EPSILON, 1], 1).indices, [0, 2]);
  });

  test("takes one magnitude and selects only the requested ranks on an owned snapshot", (): void => {
    const counts: number[][] = [];
    for (const size of [128, 256]) {
      for (const tied of [false, true]) {
        const values: number[] = Array.from({ length: size }, (_, i) =>
          -((i * 43) % (tied ? 5 : size)));
        const sorted = values.map(Math.abs).sort((a, b) => a - b);
        const expected = (share: number): number => {
          const at = share * (size - 1);
          const a = sorted[Math.floor(at)]!;
          return a + (sorted[Math.ceil(at)]! - a) * (at - Math.floor(at));
        };
        const abs = vi.spyOn(Math, "abs");
        const sort = vi.spyOn(Array.prototype, "sort");
        let median: number | null;
        let p90: number | null;
        try {
          const score = scoreRecoveryCameraResiduals(values, size);
          const before = sort.mock.calls.length;
          values.fill(99);
          if (tied) {
            p90 = score.p90Px;
            median = score.medianPx;
          } else {
            median = score.medianPx;
            p90 = score.p90Px;
          }
          counts.push([abs.mock.calls.length, before, sort.mock.calls.length]);
        } finally {
          sort.mockRestore();
          abs.mockRestore();
        }
        assert.equal(median, expected(0.5));
        assert.equal(p90, expected(0.9));
      }
    }
    assert.deepEqual(counts, [[128, 0, 0], [128, 0, 0], [256, 0, 0], [256, 0, 0]]);
  });

  test("includes threshold equality and interpolates magnitude quantiles without reordering indices", (): void => {
    const score = scoreRecoveryCameraResiduals([-4, null, 2, -5, -1], 4);
    assert.deepEqual(score.indices, [0, 2, 4]);
    assert.equal(score.medianPx, 2);
    assert.ok(Math.abs(score.p90Px! - 3.6) <= 1e-14);
  });

  test("snapshots both sides of a pixel boundary before reporting either quantile", (): void => {
    const inside = 1 - Number.EPSILON;
    const residuals = [inside, -(1 + Number.EPSILON), 1, 0, -0];
    const score = scoreRecoveryCameraResiduals(residuals, 1);
    residuals.fill(5);
    assert.deepEqual(score.indices, [0, 2, 3, 4]);
    assert.equal(score.p90Px, inside + (1 - inside) * (0.9 * 3 - 2));
    assert.equal(score.medianPx, inside / 2);
    assert.deepEqual(structuredClone(score), {
      indices: [0, 2, 3, 4], medianPx: inside / 2, p90Px: score.p90Px,
    });
  });

  test("selects inliers and reports their absolute quantiles", (): void => {
    const score = scoreRecoveryCameraResiduals([0.5, -3, null, 1, -2, 4], 3);
    assert.deepEqual(score.indices, [0, 1, 3, 4]);
    assert.ok(Math.abs(score.medianPx! - 1.5) <= 1e-15);
    assert.ok(Math.abs(score.p90Px! - 2.7) <= 1e-15);
  });

  test("reports no support, and keeps exact residuals alone at a threshold of zero", (): void => {
    assert.deepEqual(scoreRecoveryCameraResiduals([null, -2], 1), { indices: [], medianPx: null, p90Px: null });
    assert.deepEqual(scoreRecoveryCameraResiduals([5, null], 3), { indices: [], medianPx: null, p90Px: null });
    assert.deepEqual(scoreRecoveryCameraResiduals([1, 0], 0), { indices: [1], medianPx: 0, p90Px: 0 });
    assert.deepEqual(scoreRecoveryCameraResiduals([1, 0], -1), { indices: [], medianPx: null, p90Px: null });
  });

  test("Preserve flat minima and tangential uncertainty in camera and conic recovery", (): void => {
    // R1/R2: Flat weak-depth valley where the coarser 36195ebbdd8 cost=1e-6 stops early,
    // while current RECOVERY_LEAST_SQUARES_RULES (cost=1e-8) keeps descending to lower held-out residual.
    assert.equal(RECOVERY_LEAST_SQUARES_RULES.cost, 1e-8);
    interface IFlatEval {
      readonly cost: number;
      readonly r: readonly number[];
    }
    const flatResidual = (z: number): number[] => [1 + 0.002 * z * z, 0.004 * z];
    const evalFlat = ([z]: number[]): IFlatEval => {
      const r: number[] = flatResidual(z!);
      return { r, cost: 0.5 * (r[0]! * r[0]! + r[1]! * r[1]!) };
    };
    const problem = {
      evaluate: evalFlat,
      factor: ([z]: number[], at: IFlatEval) =>
        factorRecoveryDesignStep(
          { rows: [[0.004 * z!], [0.004]], right: at.r.map((v) => -v) },
          1e-12,
          { maxSingularSweeps: 64 },
        ),
      move: ([z]: number[], [dz]: number[]): number[] => [z! + dz!],
    };
    const coarseStop = refineRecoveryLeastSquares<number[], IFlatEval, number[]>(
      [0.5],
      evalFlat([0.5]),
      problem,
      50,
      { ...RECOVERY_LEAST_SQUARES_RULES, cost: 1e-6 },
    );
    const preservedStop = refineRecoveryLeastSquares<number[], IFlatEval, number[]>(
      [0.5],
      evalFlat([0.5]),
      problem,
      50,
      RECOVERY_LEAST_SQUARES_RULES,
    );
    assert.ok(
      Math.abs(preservedStop.state[0]!) < Math.abs(coarseStop.state[0]!),
      `cost=1e-8 (${preservedStop.state[0]}) must descend deeper than 1e-6 (${coarseStop.state[0]})`,
    );

    // R4: Tangential zero-slope fisheye lens exhausts interval subdivision and MUST return 0 (never certify positive slope).
    const end: number = (Math.PI / 4) * (Math.PI / 4);
    const k1: number = -4 / (3 * end);
    const k2: number = 4 / (5 * end * end);
    assert.equal(FISHEYE_PHOTO_LENS_MODEL.slope(1, [k1, k2, 0, 0]), 0);
    assert.ok(FISHEYE_PHOTO_LENS_MODEL.slope(1, [0.05, 0.01, 0, 0]) > 0.4);

    // R5: Cubic with a nearby second pass (hairpin loop) still locates exact target point.
    const hairpin: AutoMovieCubicBezierControls3 = [
      [0, 0, 0],
      [6, 8, 0],
      [-4, 8, 0],
      [2, 0, 0],
    ];
    const targetT: number = 0.78;
    const targetPoint: AutoMovieVector3Tuple = AutoMovieGeometryBernsteinAlgebra64.value(
      hairpin.map((p): AutoMovieVector3Tuple => [...p]),
      targetT,
    );
    const located: number = locateRecoveryCubicPoint(hairpin, targetPoint, 0);
    assert.ok(Math.abs(located - targetT) <= 1e-9, `located=${located} vs ${targetT}`);

    // R6: Conic error check accepts exact quadratic arc within 0.01 mm and rejects perturbed arc.
    const conicVerdict = decideRecoveryConicError(
      {
        kind: "conic",
        domain: [0, 1],
        controls: [[0, 0], [5, 10], [10, 0]],
        weight: 1,
        maximumSampleErrorMm: 0,
      },
      [{ start: 0, end: 1, residual: 0, x: [0, 5, 10], y: [0, 10, 0] }],
      0.01,
    );
    // The observed midpoint has y=5.05 while every point on the conic has y<=5.
    const displaced = decideRecoveryConicError(
      { kind: "conic", domain: [0, 1], controls: [[0, 0], [5, 10], [10, 0]], weight: 1, maximumSampleErrorMm: 0 },
      [{ start: 0, end: 1, residual: 0, x: [0, 5, 10], y: [0, 10.1, 0] }],
      0.01,
    );
    assert.equal(displaced.accepted, false);
    assert.equal(conicVerdict.accepted, true);
    assert.ok(conicVerdict.bound <= 0.01);

    // R7: Non-shrinking inscribed metaball stops within step budget and reports `unresolved`.
    let nearestCalls: number = 0;
    const nonShrinking = inscribeMetaball(
      {
        nearest(center: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
          ++nearestCalls;
          const size: number = 1 - center[0];
          return [center[0], 0.99 * size, 0];
        },
      },
      { centroid: [1, 0, 0], normal: [1, 0, 0], thickness: 2 },
      1e-6,
    );
    assert.equal(nearestCalls, 64);
    assert.ok(nonShrinking.unresolved !== undefined && nonShrinking.unresolved > 1e-6);

    // Consumer residual scoring across N=8 and 2N=16 preserves exact inliers and ranks.
    const scores = [8, 16].map((n) =>
      scoreRecoveryCameraResiduals(
        Array.from({ length: n }, (_, i) => (i % 2 === 0 ? i * 0.25 : -i * 0.25)),
        2,
      ),
    );
    assert.deepEqual(scores[0]!.indices, [0, 1, 2, 3, 4, 5, 6, 7]);
    assert.deepEqual(scores[1]!.indices, [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  });
});
