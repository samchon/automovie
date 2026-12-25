import type { IAutoMovieGarmentSolver } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { prepareGarmentCarrying } from "./prepareGarmentCarrying";

/** A grid of `side * side` steps in the plane `Z = height`, outward along `+Z`. */
function grid(side: number, step: number, height: number): { positions: Float64Array; indices: number[] } {
  const [positions, indices]: [number[], number[]] = [[], []];
  for (let j: number = 0; j <= side; ++j)
    for (let i: number = 0; i <= side; ++i) positions.push(step * (i - side / 2), step * (j - side / 2), height);
  for (let j: number = 0; j < side; ++j)
    for (let i: number = 0; i < side; ++i) {
      const a: number = j * (side + 1) + i;
      indices.push(a, a + 1, a + side + 2, a, a + side + 2, a + side + 1);
    }
  return { positions: Float64Array.from(positions), indices };
}

function wear(
  cloth: ReturnType<typeof grid>, under: readonly IAutoMovieGarmentSolver.IObstacle[] = [],
): IAutoMovieGarmentSolver.ICarried {
  return {
    ...cloth, under, clearance: 0.001, stretch: 0.5, held: [], ties: [],
    flat: cloth.indices.map((row) => ({ x: cloth.positions[3 * row]!, y: cloth.positions[3 * row + 1]! })),
  };
}

const skin = grid(20, 0.02, 0);
const lower = grid(8, 0.02, 0.003);
const upper = grid(8, 0.02, 0.006);
/** Wider than the cloth over it, whose rim so lies on it as well. */
const wide = grid(10, 0.02, 0.003);

describe("garment carrying", () => {
  it("carries a cloth with a skin that turns, and leaves it at rest on the neutral one", () => {
    const carrier = prepareGarmentCarrying(skin);
    assert.ok(carrier.success);
    const bound = carrier.value.bind(wear(lower));
    assert.ok(bound.success);
    for (const turned of [false, true]) {
      const turn = (p: ArrayLike<number>): number[] => Array.from({ length: p.length }, (_, i) =>
        turned ? p[i - i % 3 + (i + 1) % 3]! + 1 : p[i]!);
      carrier.value.pose(turn(skin.positions));
      const expected = turn(lower.positions);
      for (const [i, value] of bound.value([]).entries()) assert.ok(Math.abs(value - expected[i]!) < 1e-6);
    }
  });

  it("rests on the pose of the cloth beneath it", () => {
    const carrier = prepareGarmentCarrying(skin);
    assert.ok(carrier.success);
    const bound = carrier.value.bind(wear(upper, [{ ...wide, clearance: 0.001 }]));
    assert.ok(bound.success);
    // The cloth beneath rises above the place to which the skin carries this one.
    const raised = wide.positions.map((value, i) => i % 3 === 2 ? 0.01 : value);
    const places = bound.value([raised]);
    for (let i: number = 2; i < places.length; i += 3) assert.ok(places[i]! > 0.0109, `${places[i]}`);
  });

  it("tells a skin without a face", () => {
    assert.equal(prepareGarmentCarrying({ positions: skin.positions, indices: [] }).success, false);
  });
});
