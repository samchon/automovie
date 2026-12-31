import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ILagStretch } from "./ILagStretch";
import type { ILagSum } from "./ILagSum";
import { carryLagError } from "./carryLagError";

describe("The error of a point that follows, from step to step", (): void => {
  const [rate, wide]: readonly [number, number] = [5, 0.25];
  /** A straight chain that rests: nothing turns, nothing pulls along it, and each step is exact. */
  const calm: ILagStretch = {
    rate, wide, seconds: 0.1, turn: 0, pull: 0, need: 0, off: 0, slip: 0, place: 0, speed: 0, drift: 0, jump: 0, out: 0, ends: 0, leaves: 0, nextEnds: 0,
  };
  /** The held point is 0, and each other one hangs on the one before it. All of them are off by the same way and at rest. */
  function begin(count: number, off: number): ILagSum {
    const all = (value: number): Float64Array => Float64Array.from({ length: count + 1 }, (_, point) => (point === 0 ? 0 : value));
    return { across: all(off), quick: all(rate * off), rates: all(rate), places: all(0), speeds: all(0), gains: all(0), shifts: all(0) };
  }
  /** Carry a whole chain over some steps, and give the greatest error of each point in each step. */
  function carry(sum: ILagSum, steps: number, change: Partial<ILagStretch> = {}): readonly (readonly number[])[] {
    return Array.from({ length: steps }, () =>
      Array.from({ length: sum.across.length - 1 }, (_, k) => carryLagError(sum, { point: k + 1, parent: k }, { ...calm, ...change })));
  }

  test("errors along a straight chain at rest are never below those of the springs, fade with them and are not multiplied from point to point", (): void => {
    const off: number = 1e-6;
    const found = carry(begin(8, off), 25);
    for (const [step, errors] of found.entries())
      for (const [k, error] of errors.entries()) {
        // Each point comes back across the chain by itself, and is off along it by nothing. It goes farthest at the begin of a step.
        const turn: number = rate * calm.seconds * step;
        assert.ok(error >= off * (1 + turn) * Math.exp(-turn), `point ${k + 1} is off by more than ${error} m in step ${step}`);
        // The errors of the points before it stand at right angles to its own one at most.
        assert.ok(error <= 2 * Math.sqrt(k + 1) * off, `point ${k + 1} is only bounded by ${error} m in step ${step}`);
      }
    assert.ok(found.at(-1)!.every((error) => error < 0.01 * off), `The last errors are ${found.at(-1)!.join(", ")} m`);
  });

  test("a place that the law has elsewhere counts by its size alone, however short the steps are", (): void => {
    const place: number = 1e-6;
    const [long, short] = [[0.1, 40], [0.01, 400]].map(([seconds, steps]) => carry(begin(1, 0), steps!, { seconds: seconds!, place }).at(-1)![0]!);
    // An end that stays off for good takes the point along. One that swings about takes it three times as far at most, and the
    // greatest error of a step is bounded by what it begins with and all that it adds.
    assert.ok(long! >= place && long! <= 5 * place, `${long} m`);
    assert.ok(short! >= place && short! <= 3.3 * place, `${short} m`);
  });

  test("a turning line and a pull along it let errors grow, and nothing bounds one that comes near the distance", (): void => {
    const off: number = 1e-6;
    const last = (change: Partial<ILagStretch>): readonly number[] => carry(begin(2, off), 10, change).at(-1)!;
    const [still, turned, pulled] = [last({}), last({ turn: 2 }), last({ pull: 5 })];
    for (const [k, error] of still.entries()) assert.ok(turned[k]! > error && pulled[k]! > error);
    // A pull of more than the distance times the squared rate turns the point over, as a weight above its hold does.
    const over: readonly (readonly number[])[] = carry(begin(1, off), 10, { pull: 2 * rate * rate * wide });
    assert.ok(over.at(-1)![0]! > over[0]![0]!);
    assert.equal(carry(begin(1, 2 * wide), 1)[0]![0], Infinity);
    assert.equal(carry(begin(1, 0), 1, { place: Infinity })[0]![0], Infinity);
  });
});
