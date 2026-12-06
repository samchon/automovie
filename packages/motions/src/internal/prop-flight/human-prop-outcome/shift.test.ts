import type { IAutoMovieProjectileContinue } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { shift } from "./shift";

describe("shift", () => {
  test("moves a segment's start, and a roll's end, by the base second", () => {
    const roll = shift(ROLL, 0.75);
    assert.equal(roll.start, 1);
    if (roll.kind !== "roll") assert.fail("a roll stays a roll");
    assert.equal(roll.end, 2.25);
    const rest = shift(REST, 0.75);
    assert.equal(rest.start, 1.25);
  });

  test("keeps every other field", () => {
    assert.deepEqual({ ...shift(ROLL, 0.75), start: 0.25, end: 1.5 }, ROLL);
  });
});

const ROLL: IAutoMovieProjectileContinue.ISegment = {
  kind: "roll",
  start: 0.25,
  end: 1.5,
  origin: { x: 0, y: 0.1, z: 0 },
  velocity: { x: 1, y: 0, z: 0 },
  deceleration: 0.8,
};
const REST: IAutoMovieProjectileContinue.ISegment = {
  kind: "rest",
  start: 0.5,
  position: { x: 0, y: 0.1, z: 0 },
};
