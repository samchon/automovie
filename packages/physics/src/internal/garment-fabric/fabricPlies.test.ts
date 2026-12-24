import type { IAutoMovieGarmentFabric } from "@automovie/interface";
import assert from "node:assert/strict";
import { it } from "vitest";

import { prepareGarmentFabric } from "./prepareGarmentFabric";

const fabric: IAutoMovieGarmentFabric = {
  id: "twill", density: 0.2, thickness: 0.0005, warp: 600, weft: 400, shear: 90, bending: 4e-6, damping: 0,
};

/** A strip of cells, rolled around a cylinder and drawn out along its axis. */
function strip(plies?: number) {
  const [cells, side]: [number, number] = [8, 0.01];
  const flat = Array.from({ length: 4 * (cells + 1) }, (_, i) => ({ x: side * Math.floor(i / 4), y: side * (i % 4) }));
  const indices: number[] = [];
  for (let i: number = 0; i < cells; ++i) for (let j: number = 0; j < 3; ++j) {
    const a: number = 4 * i + j;
    indices.push(a, a + 4, a + 1, a + 1, a + 4, a + 5);
  }
  const prepared = prepareGarmentFabric({
    flat, indices, masses: flat.map(() => 1), panels: flat.map(() => "strip"), particles: flat.map((_, i) => i), seams: [], rims: [],
    ...(plies && { plies: flat.map(() => plies) }),
  }, { panels: [{ id: "strip", grain: { x: 0, y: 1 }, edges: [] }] }, fabric);
  assert.ok(prepared.success, JSON.stringify(prepared));
  const radius: number = 0.05;
  const xyz: Float64Array = Float64Array.from(flat.flatMap(({ x, y }) =>
    [radius * Math.sin(x / radius), 1.02 * y, radius * Math.cos(x / radius)]));
  const gradient: Float64Array = new Float64Array(xyz.length);
  const potential = prepared.value.potential();
  const energy = potential.evaluate(xyz, gradient);
  assert.ok(energy.success);
  let stiffness: number = 0;
  potential.tangent(xyz, (row, column, values) => {
    if (row === column) stiffness += values[0]! + values[4]! + values[8]!;
  });
  return { ...energy.value, mass: prepared.value.mass, gradient, stiffness };
}

it("makes joined plies as many times as heavy and hard to stretch, and by their square as hard to bend", () => {
  const [one, three] = [strip(), strip(3)];
  const near = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-9 * Math.abs(b);
  assert.ok(one.membrane > 0 && one.bending > 0);
  assert.ok(near(three.mass, 3 * one.mass));
  assert.ok(near(three.membrane, 3 * one.membrane), `${three.membrane} ${one.membrane}`);
  assert.ok(near(three.bending, 9 * one.bending), `${three.bending} ${one.bending}`);
  assert.ok(three.stiffness > 3 * one.stiffness && three.stiffness < 9 * one.stiffness);
  // The gradient is the slope of that energy, three stretches and nine bends.
  const [plain, single] = [strip(2), strip(1)];
  for (const i of one.gradient.keys()) {
    // g(n) = n s + n² b gives s and b from two stacks and the third from both.
    const b: number = (plain.gradient[i]! - 2 * single.gradient[i]!) / 2;
    const s: number = single.gradient[i]! - b;
    assert.ok(Math.abs(three.gradient[i]! - 3 * s - 9 * b) < 1e-9, `${i}`);
  }
});
