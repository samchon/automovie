import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";
import { strict as assert } from "node:assert";

import { prepareHumanArmTrajectoryQuadratic } from "../../../../../packages/motions/src/internal/arm-trajectory/solver/prepareHumanArmTrajectoryQuadratic";
import { prepareHumanQuadraticValue } from "../../../../../packages/motions/src/internal/quadratic/prepareHumanQuadraticValue";
import { nclose } from "../../internal/nclose";

/**
 * Price one arm linearisation at several penalties and trust bounds.
 *
 * Scenarios:
 * 1. The unit hinge below x = 1 and curvature x squared over two give x =
 *    penalty until the trust or hard upper bound takes over.
 * 2. Zero penalty solves the hard-only model and does not disturb the first
 *    compiled model. A return to positive penalty reuses that structure.
 * 3. The model value charges each solution with its current penalty.
 * 4. A soft interval that holds everywhere in the original trust box still
 *    charges a violation after the box expands past it.
 */
export function test_motions_posture_arm_penalty_reuse(): void {
  const rows: readonly IAutoMovieMotionHumanQuadraticProgram.IRow[] = [
    { index: [0], coef: [1], l: 1, u: Infinity, weight: 1 },
    { index: [0], coef: [1], l: -Infinity, u: 0.8 },
  ];
  let reads: number = 0;
  const model: IAutoMovieMotionHumanQuadraticProgram.IProblem = {
    n: 1,
    band: 0,
    p: [Float64Array.of(1)],
    q: Float64Array.of(0),
    get rows(): readonly IAutoMovieMotionHumanQuadraticProgram.IRow[] {
      ++reads;
      return rows;
    },
  };
  const value: ReturnType<typeof prepareHumanQuadraticValue> =
    prepareHumanQuadraticValue(model);
  const solve: ReturnType<typeof prepareHumanArmTrajectoryQuadratic> =
    prepareHumanArmTrajectoryQuadratic(model);
  for (const [penalty, bound, expected, preparations] of [
    [0.25, 2, 0.25, 1],
    [0.75, 2, 0.75, 1],
    [0.75, 0.1, 0.1, 1],
    [0, 2, 0, 2],
    [1.5, 2, 0.8, 2],
  ] as const) {
    const x: Float64Array | undefined = solve(
      [{ l: -bound, u: bound }],
      penalty,
    );
    assert.ok(x !== undefined);
    assert.ok(nclose(x[0]!, expected, 1e-7));
    assert.ok(
      nclose(
        value(x, undefined, penalty),
        0.5 * expected ** 2 + penalty * (1 - expected),
        1e-7,
      ),
    );
    assert.equal(
      reads,
      1 + preparations,
      "one read for value and one per sparse structure",
    );
  }

  // The upper bound on -x is inactive in the first box and active in the
  // larger one. The first box also exercises a retry using a narrower box.
  const widen: ReturnType<typeof prepareHumanArmTrajectoryQuadratic> =
    prepareHumanArmTrajectoryQuadratic({
      n: 1,
      band: 0,
      p: [Float64Array.of(1)],
      q: Float64Array.of(1),
      rows: [{ index: [0], coef: [-1], l: -Infinity, u: 0.5, weight: 1 }],
    });
  for (const [bound, expected] of [
    [0.1, -0.1],
    [0.05, -0.05],
    [2, -0.5],
  ] as const) {
    const x: Float64Array | undefined = widen([{ l: -bound, u: bound }], 1.5);
    assert.ok(x !== undefined);
    assert.ok(nclose(x[0]!, expected, 1e-7));
  }
}
