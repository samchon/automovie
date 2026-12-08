import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

import { admitHumanQuadraticProgram } from "./admitHumanQuadraticProgram";
import { equilibrateHumanQuadraticProgram } from "./equilibrateHumanQuadraticProgram";

describe("equilibrateHumanQuadraticProgram", () => {
  test("strips explicit zero row coefficients, records singleton and unordered row flags, and computes positive invertible Ruiz scales", () => {
    const problem: IAutoMovieMotionHumanQuadraticProgram.IProblem = {
      n: 3,
      band: 2,
      p: [
        new Float64Array([100, 0, 10]),
        new Float64Array([25, 0]),
        new Float64Array([4]),
      ],
      q: new Float64Array([-20, 5, -2]),
      rows: [
        { index: [0, 1], coef: [10, 0], l: 0, u: 5 },
        { index: [2, 1], coef: [2, -4], l: -3, u: 3 },
      ],
    };
    const admitted = admitHumanQuadraticProgram(problem, undefined);
    const prepared = equilibrateHumanQuadraticProgram(
      problem,
      admitted,
      new Float64Array(problem.rows.length),
    );

    assert.deepEqual([...prepared.core.start], [0, 1, 3]);
    assert.deepEqual([...prepared.core.cols], [0, 2, 1]);
    assert.equal(prepared.core.singleton[0], 0);
    assert.equal(prepared.core.singleton[1], -1);
    assert.equal(prepared.core.ordered[0], 1);
    assert.equal(prepared.core.ordered[1], 0);
    assert.ok(prepared.core.c > 0);

    for (let i: number = 0; i < problem.n; ++i) {
      assert.ok(prepared.core.d[i]! > 0);
      assert.ok(
        Math.abs(prepared.core.unscale[i]! - 1 / (prepared.core.c * prepared.core.d[i]!)) <=
          1e-12,
      );
    }
  });
});
