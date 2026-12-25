import type {
  AutoMovieCubicBezierControls3,
  AutoMovieVector3Tuple,
  IAutoMovieCubicBezierCurve64,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { settleRecoveryOpenPhases } from "./settleRecoveryOpenPhases";

describe("settleRecoveryOpenPhases", (): void => {
  /** A straight path along x with the given joints, as far from the origin as asked. */
  function path(joints: readonly number[], far: number = 0): IAutoMovieCubicBezierCurve64 {
    const at = (x: number): AutoMovieVector3Tuple => [far + x, 0, 0];
    return {
      type: "cubicBezier", name: "path", closed: false, unit: "mm", phaseUnit: "normalized",
      phaseIntervals: joints.slice(1).map((x: number, i: number): number => x - joints[i]!),
      spans: joints.slice(1).map((x: number, i: number): AutoMovieCubicBezierControls3 => {
        const from: number = joints[i]!;
        return [at(from), at(from + (x - from) / 3), at(from + (2 * (x - from)) / 3), at(x)];
      }),
    };
  }
  /** The phases at which the spans of a path end. */
  function ends({ phaseIntervals }: IAutoMovieCubicBezierCurve64): number[] {
    let phase: number = 0;
    return phaseIntervals.map((width: number): number => (phase += width));
  }

  test("gives copies that rounding parted one phase, and keeps true joints apart", (): void => {
    const [a, b] = settleRecoveryOpenPhases([
      path([0, 0.3, 0.7, 1]),
      path([0, 0.3 + 4 * Number.EPSILON, 0.6, 1]),
    ]).map(ends);
    assert.equal(a![0], b![0]);
    assert.ok(Math.abs(a![1]! - 0.7) <= 1e-13 && Math.abs(b![1]! - 0.6) <= 1e-13);
    assert.equal(a![2], 1);
    assert.equal(b![2], 1);
  });

  test("allows more where the same path lies farther from the origin", (): void => {
    // A coordinate near 1000 is rounded a thousand times as much as one near 1.
    const parted: number = 0.3 + 1000 * Number.EPSILON;
    const joined = (far: number): boolean => {
      const [a, b] = settleRecoveryOpenPhases([path([0, 0.3, 1], far), path([0, parted, 1], far)]).map(ends);
      return a![0] === b![0];
    };
    assert.equal(joined(0), false);
    assert.equal(joined(1000), true);
  });

  test("never lets two joints of one path become one", (): void => {
    const close: number = 0.3 + 1024 * Number.EPSILON;
    const [only] = settleRecoveryOpenPhases([path([0, 0.3, close, 1], 1000)]);
    assert.ok(only!.phaseIntervals.every((width: number): boolean => width > 0));
  });
});
