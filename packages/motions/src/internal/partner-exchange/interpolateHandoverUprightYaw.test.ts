import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { interpolateHandoverUprightYaw } from "./interpolateHandoverUprightYaw";

describe("interpolateHandoverUprightYaw", () => {
  // The path starts at 1 s with a turn of 10 degrees and passes instants at
  // 2 s (30 degrees) and 4 s (-10 degrees).
  const turn: (t: number) => number = interpolateHandoverUprightYaw(1, [1, 2, 4], [10, 30, -10]);

  test("holds the first turn up to the path's start", () => {
    assert.equal(turn(0), 10);
    assert.equal(turn(1), 10);
  });

  test("reads each instant's turn exactly and interpolates linearly between", () => {
    assert.equal(turn(2), 30);
    // A quarter of the way from 1 s to 2 s: 10 + 0.25 * 20.
    assert.equal(turn(1.25), 15);
    // Halfway from 2 s to 4 s: 30 + 0.5 * (-40).
    assert.equal(turn(3), 10);
  });

  test("holds the last instant's turn after the path", () => {
    assert.equal(turn(4.5), -10);
    assert.equal(turn(100), -10);
  });

  test("returns one turn for repeated and out-of-order reads", () => {
    const forward: number[] = [3, 1.5, 4.5].map(turn);
    const backward: number[] = [4.5, 1.5, 3].map(turn).reverse();
    assert.deepEqual(forward, backward);
  });
});
