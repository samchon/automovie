import type { IAutoMovieGarmentFabric } from "@automovie/interface";
import assert from "node:assert/strict";
import { it } from "vitest";

import { prepareGarmentFabric } from "./prepareGarmentFabric";

const fabric: IAutoMovieGarmentFabric = {
  id: "knit", density: 0.2, thickness: 0.05, warp: 80, weft: 40, shear: 5, bending: 1e-9, damping: 0,
};
/** Corners a metre along each yarn lie half a diagonal from the opposite side. */
const PACKED: number = fabric.thickness * Math.SQRT2;

/** One right triangle whose weft side leans over until its height is the given share. */
function lean(share: number): Float64Array {
  return Float64Array.of(0, 0, 0, 1, 0, 0, Math.sqrt(1 - share * share), share, 0);
}

function sheet() {
  const flat = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }];
  const prepared = prepareGarmentFabric({
    flat, indices: [0, 1, 2], masses: [1, 1, 1], panels: ["sheet", "sheet", "sheet"], particles: [0, 1, 2], seams: [], rims: [],
  }, { panels: [{ id: "sheet", grain: { x: 1, y: 0 }, edges: [] }] }, fabric);
  assert.ok(prepared.success, JSON.stringify(prepared));
  return prepared.value.potential();
}

it("lets a face lean by its yarns alone until it is as low as the cloth is thick, and never lie flat", () => {
  const potential = sheet();
  const read = (share: number): number => {
    const energy = potential.energy(lean(share));
    assert.ok(energy.success);
    return energy.value.membrane;
  };
  const yarns = (share: number): number => fabric.shear * (1 - share * share) / 4;
  assert.ok(Math.abs(read(1.01 * PACKED) - yarns(1.01 * PACKED)) < 1e-12);
  assert.ok(read(0.5 * PACKED) > yarns(0.5 * PACKED));
  // Every time the rest shrinks to an eighth it costs as much again, so no finite push takes all of it.
  for (let share: number = PACKED / 8; share > 1e-9; share /= 8)
    assert.ok(read(share / 8) - read(share) > 0.99 * Math.log(8) * fabric.warp / 2);
});

it("differentiates the resistance, and its tangent is never less than the exact one", () => {
  const potential = sheet();
  const h: number = 1e-7;
  for (const share of [0.1 * PACKED, 0.4 * PACKED, 0.9 * PACKED]) {
    const x: Float64Array = lean(share).map((value, i) => value + 0.01 * share * Math.cos(i));
    for (let seed: number = 1; seed < 6; ++seed) {
      const direction: Float64Array = Float64Array.from({ length: 9 }, (_, i) => Math.sin(seed * i + seed));
      const at = (t: number) => {
        const gradient: Float64Array = new Float64Array(9);
        const energy = potential.evaluate(x.map((value, i) => value + t * h * share * direction[i]!), gradient);
        assert.ok(energy.success);
        return { energy: energy.value.membrane, slope: gradient.reduce((sum, value, i) => sum + value * direction[i]!, 0) };
      };
      const [before, here, after] = [at(-1), at(0), at(1)];
      const slope: number = (after.energy - before.energy) / (2 * h * share);
      assert.ok(Math.abs(here.slope - slope) < 1e-4 * (1 + Math.abs(slope)), `${here.slope} vs ${slope}`);
      let projected: number = 0;
      potential.tangent(x, (row, column, values): void => {
        for (let p: number = 0; p < 3; ++p)
          for (let q: number = 0; q < 3; ++q)
            projected += (row === column ? 1 : 2) * values[3 * p + q]! * direction[3 * row + p]! * direction[3 * column + q]!;
      });
      const exact: number = (after.slope - before.slope) / (2 * h * share);
      assert.ok(projected > 0 && projected >= exact - 1e-4 * Math.abs(exact), `${projected} vs ${exact}`);
    }
  }
});
