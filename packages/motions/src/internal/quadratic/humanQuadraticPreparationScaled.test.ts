import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

import {
  assert,
  describe,
  test,
} from "../../../../../tooling/test-runner/src/support/unit";
import { humanQuadraticPreparationScaled } from "./humanQuadraticPreparationScaled";

describe("humanQuadraticPreparationScaled", () => {
  test("carries the normalized curvature through all ten Ruiz steps", () => {
    const { scaled } = humanQuadraticPreparationScaled({
      n: 1,
      band: 0,
      p: [Float64Array.of(4)],
      q: Float64Array.of(8),
      rows: [],
    });
    // The first cost normalization gives curvature 1/4 and q = 1.
    // Each following scalar step replaces curvature by its square root.
    const curvature: number = Math.pow(0.25, 1 / 2 ** 9);
    const variableScale: number = 2 * curvature;
    assert.ok(Math.abs(scaled.p[0]![0]! - curvature) <= ROUNDING);
    assert.ok(Math.abs(scaled.q[0]! - 1) <= ROUNDING);
    assert.ok(Math.abs(scaled.d[0]! - variableScale) <= ROUNDING);
    assert.ok(Math.abs(scaled.c - 1 / (8 * variableScale)) <= ROUNDING);
  });

  test("normalizes signed off-diagonal curvature while keeping a raw signed zero", () => {
    const { scaled, prepared } = humanQuadraticPreparationScaled({
      n: 3,
      band: 2,
      p: [Float64Array.of(4, -2, -0), Float64Array.of(4, 0), Float64Array.of(4)],
      q: Float64Array.of(0, 0, 0),
      rows: [],
    });
    assert.deepEqual(scaled.p, [
      Float64Array.of(1, -0.5, -0),
      Float64Array.of(1, 0),
      Float64Array.of(1),
    ]);
    assert.deepEqual(scaled.d, Float64Array.of(0.5, 0.5, 0.5));
    assert.deepEqual(prepared.p[0], Float64Array.of(4, -2, -0));
  });

  test("uses fixed variable and cost scales and keeps an unbounded interval side", () => {
    const { scaled } = humanQuadraticPreparationScaled(
      {
        n: 1,
        band: 0,
        p: [Float64Array.of(4)],
        q: Float64Array.of(8),
        rows: [{ index: [0], coef: [2], l: -Infinity, u: 3 }],
      },
      { d: Float64Array.of(0.5), c: 2 },
    );
    assert.equal(scaled.p[0]![0], 2);
    assert.equal(scaled.q[0], 8);
    assert.equal(scaled.vals[0], 1);
    assert.equal(scaled.lo[0], -Infinity);
    assert.equal(scaled.hi[0], 3);
  });

  test("refuses reversed bounds and entries outside the admitted band", () => {
    const base: IAutoMovieMotionHumanQuadraticProgram.IProblem = {
      n: 2,
      band: 0,
      p: [Float64Array.of(1), Float64Array.of(1)],
      q: Float64Array.of(0, 0),
      rows: [],
    };
    assert.throws(
      () => humanQuadraticPreparationScaled({
        ...base,
        rows: [{ index: [0], coef: [1], l: 2, u: 1 }],
      }),
      { name: "RangeError", message: "Malformed quadratic row 0" },
    );
    assert.throws(
      () => humanQuadraticPreparationScaled({
        ...base,
        rows: [{ index: [0, 1], coef: [1, 0], l: 0, u: 1 }],
      }),
      { name: "RangeError", message: "Quadratic row 0 couples variables beyond the band" },
    );
  });
});

const ROUNDING: number = 2e-15;
