import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IHumanQuadraticBandScaled } from "./IHumanQuadraticBandScaled";
import type { IHumanQuadraticWorkspaceFactor } from "./IHumanQuadraticWorkspaceFactor";
import { prepareHumanQuadraticBandFactor } from "./prepareHumanQuadraticBandFactor";

// Two variables of unit curvature and one ordered row a = (1, 1).
const scaled: IHumanQuadraticBandScaled = {
  n: 2,
  m: 1,
  band: 1,
  p: [Float64Array.of(1, 0), Float64Array.of(1)],
  diagonal: true,
  q: Float64Array.of(0, 0),
  qNorm: 0,
  unscaledQNorm: 0,
  start: Int32Array.of(0, 2),
  cols: Int32Array.of(0, 1),
  vals: Float64Array.of(1, 1),
  ordered: Uint8Array.of(1),
  singleton: Int32Array.of(-1),
  transpose: {
    start: Int32Array.of(0, 1, 2),
    rows: Int32Array.of(0, 0),
    entries: Int32Array.of(0, 1),
  },
  lo: Float64Array.of(0),
  hi: Float64Array.of(1),
  weight: Float64Array.of(-1),
  d: Float64Array.of(1, 1),
  e: Float64Array.of(1),
  c: 1,
  unscale: Float64Array.of(1, 1),
};

function near(a: Float64Array, b: readonly number[]): boolean {
  return (
    a.length === b.length &&
    b.every((v: number, i: number): boolean => Math.abs(a[i]! - v) <= 1e-15)
  );
}

describe("prepareHumanQuadraticBandFactor", () => {
  test("factors P + sigma I + rho a a^T as U^T U", () => {
    // K = [[1 + 1 + 2, 2], [2, 1 + 1 + 2]] = [[4, 2], [2, 4]]:
    // U = [[2, 1], [0, sqrt(3)]].
    const u: IHumanQuadraticWorkspaceFactor =
      prepareHumanQuadraticBandFactor(scaled, 1)(Float64Array.of(2));
    assert.ok(near(u.system[0]!, [2, 1]));
    assert.ok(near(u.system[1]!, [Math.sqrt(3)]));
  });

  test("rebuilds each factor from the curvature, not the last factor", () => {
    const factor = prepareHumanQuadraticBandFactor(scaled, 1);
    factor(Float64Array.of(2));
    // With rho = 0, K = 2 I and U = sqrt(2) I.
    const u: IHumanQuadraticWorkspaceFactor = factor(Float64Array.of(0));
    assert.ok(near(u.system[0]!, [Math.SQRT2, 0]));
    assert.ok(near(u.system[1]!, [Math.SQRT2]));
  });
});
