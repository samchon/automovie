import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IGarmentObstacle } from "./IGarmentObstacle";
import { prepareGarmentContacts } from "./prepareGarmentContacts";

const CLEARANCE: number = 0.01;
const SIDE: number = 4;

/** A level plate at the given height, under one corner of the sheet. */
function plate(x: number, height: number): IGarmentObstacle {
  return {
    positions: [x, height, 0, x + 0.4, height, 0, x, height, 0.4],
    indices: [0, 2, 1],
    clearance: CLEARANCE,
  };
}

/** How far a level sheet at height 1 falls before it meets the plates. */
function fall(obstacles: readonly IGarmentObstacle[], limit: number): number {
  const indices: number[] = [];
  for (let i: number = 0; i < SIDE; ++i)
    for (let j: number = 0; j < SIDE; ++j) {
      const at: number = i * (SIDE + 1) + j;
      indices.push(at, at + 1, at + SIDE + 1, at + 1, at + SIDE + 2, at + SIDE + 1);
    }
  const count: number = (SIDE + 1) ** 2;
  const contacts = prepareGarmentContacts({
    count, held: new Set(), indices, rest: (): number => 1, obstacles, thickness: 0.001, activation: 0.001,
  });
  for (let i: number = 0; i < count; ++i) {
    contacts.positions.set([i % (SIDE + 1), 1, Math.floor(i / (SIDE + 1))], 3 * i);
    contacts.steps.set([0, -1, 0], 3 * i);
  }
  return contacts.advance(limit);
}

describe("prepareGarmentContacts", () => {
  it("stops a falling sheet before the nearest surface, in whatever order they come", () => {
    const high: IGarmentObstacle = plate(2.3, 0.7);
    const others: IGarmentObstacle[] = [plate(0.3, 0.1), plate(1.3, 0.4), plate(3.3, 0.2)];
    for (const obstacles of [[high, ...others], [...others, high]]) {
      const time: number = fall(obstacles, 1);
      assert.ok(time <= 0.3 - CLEARANCE, `${time}`);
      assert.ok(time > 0.8 * (0.3 - CLEARANCE), `${time}`);
    }
    // Without the nearest one the sheet falls on to the next.
    const next: number = fall(others, 1);
    assert.ok(next <= 0.6 - CLEARANCE && next > 0.8 * (0.6 - CLEARANCE), `${next}`);
    // A fall that ends above every surface is not cut.
    assert.equal(fall([high, ...others], 0.25), 0.25);
  });
});
