import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

import { admitHumanQuadraticProgram } from "./admitHumanQuadraticProgram";
import { equilibrateHumanQuadraticProgram } from "./equilibrateHumanQuadraticProgram";

function baseProblem(): IAutoMovieMotionHumanQuadraticProgram.IProblem {
  return {
    n: 3,
    band: 1,
    p: [
      new Float64Array([2, -0.5]),
      new Float64Array([3, 0]),
      new Float64Array([4]),
    ],
    q: new Float64Array([-1, 2, -3]),
    rows: [
      { index: [0, 1], coef: [1, 0], l: 0, u: 5 },
      { index: [1, 2], coef: [2, -1], l: -1, u: 4 },
    ],
  };
}

describe("admitHumanQuadraticProgram", () => {
  test("counts nonzero CSR entries and tracks independent curvature, linear, row and topology reuse", () => {
    const problem = baseProblem();
    const first = admitHumanQuadraticProgram(problem, undefined);
    assert.equal(first.entries, 3);
    assert.equal(first.same, false);

    const prepared = equilibrateHumanQuadraticProgram(
      problem,
      first,
      new Float64Array(problem.rows.length),
    );
    const identical = admitHumanQuadraticProgram(problem, prepared);
    assert.deepEqual(identical, {
      entries: 3,
      same: true,
      curvature: true,
      linear: true,
      rows: true,
      topology: true,
    });

    const changedLinear = admitHumanQuadraticProgram(
      { ...problem, q: new Float64Array([0, 2, -3]) },
      prepared,
    );
    assert.equal(changedLinear.same, false);
    assert.equal(changedLinear.curvature, true);
    assert.equal(changedLinear.linear, false);
    assert.equal(changedLinear.rows, true);
    assert.equal(changedLinear.topology, true);

    const changedRowValue = admitHumanQuadraticProgram(
      {
        ...problem,
        rows: [
          problem.rows[0]!,
          { index: [1, 2], coef: [3, -1], l: -1, u: 4 },
        ],
      },
      prepared,
    );
    assert.equal(changedRowValue.topology, true);
    assert.equal(changedRowValue.rows, false);
  });

  test("rejects malformed dimensions, inverted bounds, negative weights, out-of-range columns and band violations", () => {
    const problem = baseProblem();
    assert.throws(
      () => admitHumanQuadraticProgram({ ...problem, q: new Float64Array(2) }, undefined),
      RangeError,
    );
    assert.throws(
      () =>
        admitHumanQuadraticProgram(
          { ...problem, rows: [{ index: [0], coef: [1], l: 3, u: 2 }] },
          undefined,
        ),
      RangeError,
    );
    assert.throws(
      () =>
        admitHumanQuadraticProgram(
          { ...problem, rows: [{ index: [0], coef: [1], l: 0, u: 1, weight: -1 }] },
          undefined,
        ),
      RangeError,
    );
    assert.throws(
      () =>
        admitHumanQuadraticProgram(
          { ...problem, rows: [{ index: [0, 2], coef: [1, 0], l: 0, u: 1 }] },
          undefined,
        ),
      /beyond the band/u,
    );
  });
});
