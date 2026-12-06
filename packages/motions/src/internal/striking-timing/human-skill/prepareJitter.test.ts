import type { IAutoMovieRandom } from "@automovie/interface";

import { prepareJitter } from "./prepareJitter";

import { motionActionContext } from "../../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

/** A stream whose Box-Muller pair at index 0 gives exactly `z`. */
function drawing(z: number): IAutoMovieRandom {
  // u = exp(-z^2 / 2) and v = 0 or 1/2 give sqrt(-2 ln u) cos(2 pi v) = z.
  const u: number = Math.exp(-(z * z) / 2);
  const v: number = z < 0 ? 0.5 : 0;
  const stream: IAutoMovieRandom = {
    seed: "unit",
    block: () => [0, 0, 0, 0],
    uint32: () => 0,
    float: (index: number): number => (index === 0 ? u : v),
    stream: () => stream,
  };
  return stream;
}

// Probabilists' Gauss-Hermite nodes and weights for N(0, 1), five points.
const NODES: readonly (readonly [number, number])[] = [
  [-2.8569700138728056, 0.011257411327720691],
  [-1.3556261799742657, 0.2220759220056126],
  [0, 0.5333333333333333],
  [1.3556261799742657, 0.2220759220056126],
  [2.8569700138728056, 0.011257411327720691],
];

test("draws a log-normal duration whose mean is the authored duration", () => {
  for (const p of [0, 0.5, 1]) {
    const jitter = prepareJitter(motionActionContext.skill(p, "unit"));
    for (const duration of [0.1, 0.6, 2]) {
      const mean: number = NODES.reduce((sum: number, [z, w]): number => sum + w * jitter(drawing(z), duration), 0);
      assert.ok(Math.abs(mean / duration - 1) < 1e-7, `p ${p}, ${duration} s: ${mean}`);
    }
  }
});

test("orders draws with the normal deviate and spreads less with timing skill", () => {
  const novice = prepareJitter(motionActionContext.skill(0, "unit"));
  const elite = prepareJitter(motionActionContext.skill(1, "unit"));
  assert.ok(novice(drawing(-1), 0.5) < novice(drawing(0), 0.5) && novice(drawing(0), 0.5) < novice(drawing(1), 0.5));
  const width = (jitter: typeof novice): number => jitter(drawing(1), 0.5) - jitter(drawing(-1), 0.5);
  assert.ok(width(elite) < width(novice));
});

test("passes a non-positive duration through", () => {
  const jitter = prepareJitter(motionActionContext.skill(0.5, "unit"));
  assert.equal(jitter(drawing(1), 0), 0);
  assert.equal(jitter(drawing(1), -0.2), -0.2);
});
