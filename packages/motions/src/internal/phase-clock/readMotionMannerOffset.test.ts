import type { IAutoMovieRandom } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { readMotionMannerOffset } from "./readMotionMannerOffset";

/** A stream that draws the given value at each index and records the float reads. */
function stream(draws: Record<number, number>, read: number[] = []): IAutoMovieRandom {
  const random: IAutoMovieRandom = {
    seed: "fixed",
    uint32: (index: number): number => Math.floor(draws[index]! * 2 ** 32),
    block: (index: number): [number, number, number, number] => [
      random.uint32(index),
      random.uint32(index),
      random.uint32(index),
      random.uint32(index),
    ],
    float: (index: number): number => {
      read.push(index);
      return draws[index]!;
    },
    stream: (): IAutoMovieRandom => random,
  };
  return random;
}

test("gives 1 without variation, drawing nothing", () => {
  const read: number[] = [];
  assert.equal(readMotionMannerOffset(0, [0.5, 0.25], 0, stream({}, read), 3), 1);
  assert.deepEqual(read, []);
});

test("offsets within the bound the skill sets between the novice's and the elite's", () => {
  // A draw of 0.75 is half the bound upward: 2 * 0.75 - 1 = 0.5.
  const draws: IAutoMovieRandom = stream({ 2: 0.75 });
  assert.equal(readMotionMannerOffset(1, [0.5, 0.25], 0, draws, 2), 1.25);
  assert.equal(readMotionMannerOffset(1, [0.5, 0.25], 1, draws, 2), 1.125);
  // Halfway in skill the bound is 0.375; half the variation halves it.
  assert.equal(readMotionMannerOffset(0.5, [0.5, 0.25], 0.5, draws, 2), 1.09375);
});

test("reaches the bound's full width downward at a draw of 0, at the given index", () => {
  const read: number[] = [];
  assert.equal(readMotionMannerOffset(1, [0.5, 0.25], 0, stream({ 7: 0 }, read), 7), 0.5);
  assert.deepEqual(read, [7]);
});
