import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { findPass } from "./findPass";

describe("findPass", (): void => {
  const stillTarget = (x: number, y: number, z: number): IAutoMovieStagedCurve => ({
    kind: "place",
    width: 3,
    times: Float64Array.of(0, 2),
    coefficients: Float64Array.of(x, 0, 0, 0, y, 0, 0, 0, z, 0, 0, 0),
  });

  test("finds nearest pass on a straight line with far fewer reads than 16 initial spans", (): void => {
    let reads: number = 0;
    const { first, nearest } = findPass(
      (t, out) => {
        ++reads;
        // Moves linearly from (-1, 0.05, 0) to (1, 0.05, 0) over [0, 2]; nearest at t = 1, distance 0.05.
        out[0] = -1 + t;
        out[1] = 0.05;
        out[2] = 0;
        out[3] = 1;
        out[4] = 0;
        out[5] = 0;
      },
      stillTarget(0, 0, 0),
      0,
      2,
      0.1,
    );
    assert.ok(first !== null);
    assert.ok(Math.abs(nearest.second - 1) < 1e-9);
    assert.ok(Math.abs(nearest.distance - 0.05) < 1e-9);
    // 4 initial spans (5 endpoint reads + 4 * 3 leaf Newton reads = 17) vs old 16 spans (17 + 16 * 3 = 65).
    assert.ok(reads <= 24, `expected <= 24 reads on straight line, got ${reads}`);
  });

  test("the first pass on a repeated target can lie just after a jump", () => {
    const far = stillTarget(4, 0, 0);
    const target = {
      ...far, times: Float64Array.of(0, 0.111, 0.112, 1),
      coefficients: Float64Array.of(...far.coefficients, ...stillTarget(2, 0, 0).coefficients, ...far.coefficients),
      repeats: { count: 2, rise: Float64Array.of(-2, 0, 0) },
    };
    const { first, nearest } = findPass((_time, out) => out.fill(0), target, 0, 2, 0.001);
    assert.ok(first && first.second > 1.111 && first.second < 1.112);
    assert.equal(nearest.distance, 0);
  });

  test("finds curved parabolic pass accurately with direct curvature splitting", (): void => {
    // Ball moving along x(t)=t, y(t)=2t - t^2 passes through (1, 1, 0) at t=1.
    const { first, nearest } = findPass(
      (t, out) => {
        out[0] = t;
        out[1] = 2 * t - t * t;
        out[2] = 0;
        out[3] = 1;
        out[4] = 2 - 2 * t;
        out[5] = 0;
      },
      stillTarget(1, 1, 0),
      0,
      2,
      0.01,
    );
    assert.ok(first !== null);
    assert.ok(Math.abs(nearest.second - 1) < 1e-6);
    assert.ok(nearest.distance < 1e-6);
  });
});
