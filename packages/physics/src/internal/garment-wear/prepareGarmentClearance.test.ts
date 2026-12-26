import type { IAutoMovieGarmentSolver } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareGarmentClearance } from "./prepareGarmentClearance";

const fabric = {
  id: "sheet", density: 0.2, thickness: 0.001, warp: 200, weft: 200, shear: 20, bending: 1e-5, damping: 0.05,
};
/** A level square of two triangles that looks up. */
function square(half: number, y: number): { readonly positions: Float64Array; readonly indices: readonly number[] } {
  return {
    positions: Float64Array.of(-half, y, -half, -half, y, half, half, y, half, half, y, -half),
    indices: [0, 1, 2, 0, 2, 3],
  };
}
const floor = square(1, 0);

/** Whether a cloth of one square clears the floor and what lies on it. */
function clears(
  { positions, indices }: { readonly positions: Float64Array; readonly indices: readonly number[] },
  under: readonly IAutoMovieGarmentSolver.IObstacle[] = [],
): boolean {
  const prepared = prepareGarmentClearance({
    support: { wearer: { ...floor, joints: {} }, fabric, clearance: 0.002 },
    under,
    indices,
    count: positions.length / 3,
  });
  assert.ok(prepared.success);
  return prepared.value(positions) === null;
}

test("a cloth is clear of what it lies on from the stated distance on", (): void => {
  assert.ok(clears(square(0.1, 0.0021)));
  assert.ok(!clears(square(0.1, 0.0015)));
  assert.ok(clears(square(0.1, 0.0021), [{ ...square(0.1, -0.001), clearance: 0.001 }]));
  assert.ok(!clears(square(0.1, 0.0021), [{ ...square(0.1, 0.0016), clearance: 0.001 }]));
});

test("a cloth keeps its own thickness from itself where its faces do not join", (): void => {
  const layers = (gap: number) => {
    const [low, high] = [square(0.1, 0.01), square(0.1, 0.01 + gap)];
    return {
      positions: Float64Array.of(...low.positions, ...high.positions),
      indices: [...low.indices, ...high.indices.map((point) => point + 4)],
    };
  };
  assert.ok(clears(layers(0.0011)));
  assert.ok(!clears(layers(0.0006)));
});

test("an open obstacle with clearance wider than cloth thickness still blocks a cloth lying on the original surface", (): void => {
  const prepared = prepareGarmentClearance({
    support: {
      wearer: { positions: Float64Array.of(0, 0, 1, 1, 0, 1, 0, 1, 1), indices: [0, 1, 2], joints: {} },
      fabric,
      clearance: 0.00625,
    },
    under: [],
    indices: [0, 1, 2],
    count: 3,
  });
  assert.ok(prepared.success);
  // Cloth coincident with the original open triangle at z = 1 (and inside the clearance band at z = 1.003) must fail clearance.
  assert.ok(prepared.value(Float64Array.of(0.1, 0.1, 1, 0.5, 0.1, 1, 0.1, 0.5, 1)) !== null);
  assert.ok(prepared.value(Float64Array.of(0.1, 0.1, 1.003, 0.5, 0.1, 1.003, 0.1, 0.5, 1.003)) !== null);
  // Cloth strictly outside clearance + half-thickness at z = 1.01 must pass.
  assert.equal(prepared.value(Float64Array.of(0.1, 0.1, 1.01, 0.5, 0.1, 1.01, 0.1, 0.5, 1.01)), null);
});
