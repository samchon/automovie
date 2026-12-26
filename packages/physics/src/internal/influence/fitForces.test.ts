import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { fitForces } from "./fitForces";

describe("fitForces bounded monotone Hermite fitting", (): void => {
  test("fits a smooth cubic force in one piece without subdivision", (): void => {
    let reads: number = 0;
    const fit = fitForces(
      (t, out) => {
        ++reads;
        out[0] = 2 + 3 * t - 4 * t * t + 0.5 * t * t * t;
        out[1] = -1 + 2 * t;
        out[2] = 5;
      },
      3,
      [0, 2],
      [],
      [1e-6],
    );
    assert.equal(fit.coefficients.length, 1);
    assert.deepEqual(fit.times, [0, 2]);
    assert.equal(fit.miss, null);
    assert.ok(reads <= 12, `expected <= 12 reads for exact cubic, got ${reads}`);
  });

  test("caps pieces and read evaluations on a non-dyadic un-signaled step discontinuity without runaway bisection", (): void => {
    let reads: number = 0;
    const fit = fitForces(
      (t, out) => {
        ++reads;
        out[0] = t < 0.3 ? 0 : 100;
        out[1] = 0;
        out[2] = 0;
      },
      3,
      [0, 1],
      [],
      [1e-3],
    );
    assert.ok(fit.coefficients.length <= 128, `expected bounded piece count, got ${fit.coefficients.length}`);
    assert.ok(reads <= 600, `expected bounded reads on discontinuity, got ${reads}`);
    assert.ok(fit.miss !== null && fit.miss.error > 1);
  });

  test("handles a dyadic midpoint step jump cleanly without Hermite overshoot", (): void => {
    const fit = fitForces(
      (t, out) => {
        out[0] = t < 0.5 ? 0 : 100;
        out[1] = 0;
        out[2] = 0;
      },
      3,
      [0, 1],
      [],
      [1e-3],
    );
    assert.equal(fit.miss, null);
    for (let i: number = 0; i <= 100; ++i) {
      const t: number = i / 100;
      let piece: number = 0;
      while (piece + 1 < fit.coefficients.length && t >= fit.times[piece + 1]!)
        ++piece;
      const approx: number = Cubic.cubicValue(fit.coefficients[piece]!, 0, t - fit.times[piece]!);
      assert.ok(approx >= -1e-6 && approx <= 100 + 1e-6, `overshoot at t=${t}: ${approx}`);
    }
  });

  test("converges within tolerance on a smooth narrow peak without false stall termination", (): void => {
    const peak = (t: number): number => 1 / ((t - 0.3) * (t - 0.3) + 0.0005);
    const fit = fitForces(
      (t, out) => {
        out[0] = peak(t);
        out[1] = 0;
        out[2] = 0;
      },
      3,
      [0, 1],
      [],
      [0.5],
    );
    assert.equal(fit.miss, null);
    assert.ok(fit.coefficients.length <= 512);
    for (let i: number = 0; i <= 200; ++i) {
      const t: number = i / 200;
      let piece: number = 0;
      while (piece + 1 < fit.coefficients.length && t >= fit.times[piece + 1]!)
        ++piece;
      const approx: number = Cubic.cubicValue(fit.coefficients[piece]!, 0, t - fit.times[piece]!);
      assert.ok(Math.abs(approx - peak(t)) <= 0.5, `miss at t=${t}: ${approx} vs ${peak(t)}`);
    }
  });
});
