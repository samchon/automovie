import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { boundSlip } from "./boundSlip";

type Pair = readonly [number, number];

/** How a slip goes on by `s' = g - c s / |s|` with `g` along X, in steps so short that their error is none here. */
const follow = ([x, z]: Pair, draw: number, rubs: number, seconds: number): Pair => {
  const steps: number = 2_000;
  const h: number = seconds / steps;
  let own: Pair = [x, z];
  const rate = ([a, b]: Pair): Pair => {
    const size: number = Math.hypot(a, b);
    return [draw - (rubs * a) / size, (-rubs * b) / size];
  };
  for (let k: number = 0; k < steps; ++k) {
    const [a, b]: Pair = rate(own);
    const [c, d]: Pair = rate([own[0] + (h / 2) * a, own[1] + (h / 2) * b]);
    own = [own[0] + h * c, own[1] + h * d];
  }
  return own;
};
const lift = ([x, z]: Pair): readonly number[] => [x, 0, z];

describe("boundSlip", (): void => {
  const END: number = 0.4;

  test.each([[3.4, 3.2], [2, 5], [0, 1]])("the slip under %f and a friction of %f m/s² lies within the bound, which falls with the square of the step", (draw, rubs) => {
    const bounds: number[] = [];
    for (const count of [24, 48]) {
      const length: number = END / count;
      let [own, error]: [Pair, number] = [[0, 3], 0];
      for (let k: number = 0; k < count; ++k) {
        // Friction acts along the middle of a first try, as a step takes it.
        const size: number = Math.hypot(...own);
        const tried: Pair = [own[0] + length * (draw - (rubs * own[0]) / size), own[1] - (length * rubs * own[1]) / size];
        const both: Pair = [own[0] + tried[0], own[1] + tried[1]];
        const whole: number = Math.hypot(...both);
        const next: Pair = [own[0] + length * (draw - (rubs * both[0]) / whole), own[1] - (length * rubs * both[1]) / whole];
        const { most, last, room } = boundSlip({ first: lift(own), last: lift(next), length, draws: [draw, 0, 0], rubs, idle: 1e-12, before: error });
        assert.ok(last <= most * (1 + 1e-12) && most < room, `${last} ${most} ${room}`);
        [own, error] = [next, last];
      }
      const [x, z]: Pair = follow([0, 3], draw, rubs, END);
      const missed: number = Math.hypot(own[0] - x, own[1] - z);
      assert.ok(missed <= error, `${missed} is beyond ${error}`);
      bounds.push(error);
    }
    // The slip that does not turn has the error of rounding alone.
    if (draw > 0) assert.ok(bounds[1]! < bounds[0]! / 3 && bounds[0]! < 0.01, `${bounds}`);
    else assert.ok(bounds[0]! < 1e-10, `${bounds}`);
  });

  test("a face that holds the ball brings an error of the slip to 0, and a steeper one proves nothing at a slip of 0", (): void => {
    const still = { first: [0, 0, 0], last: [0, 0, 0], length: 0.1, rubs: 5, idle: 1e-12, before: 0.4 };
    // It falls by 3 m/s², whatever its direction is.
    const { most, last } = boundSlip({ ...still, draws: [2, 0, 0] });
    assert.ok(most >= 0.4 && last >= 0.1 && last < 0.1 + 1e-12, `${most} ${last}`);
    assert.equal(boundSlip({ ...still, draws: [6, 0, 0] }).most, Infinity);
  });

  test("a step that ends the slip counts the friction along its begin", (): void => {
    // It stops within the step from 0.5 m/s with a friction of 5 m/s², which is the law itself.
    const { most, room } = boundSlip({ first: [0.5, 0, 0], last: [0, 0, 0], length: 0.1, draws: [0, 0, 0], rubs: 5, idle: 1e-12, before: 0 });
    // At a slip of 0 the direction is open, so an error is left that is as great as the root of the rounding.
    assert.ok(most < 1e-6 && room === 0, `${most}`);
  });
});
