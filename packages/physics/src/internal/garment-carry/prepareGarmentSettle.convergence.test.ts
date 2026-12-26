import type { IAutoMovieVector2 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { GarmentPoint } from "../garment-wear/GarmentPoint";
import { clearGarmentStart } from "../garment-wear/clearGarmentStart";
import { prepareGarmentSettle } from "./prepareGarmentSettle";
import { prepareGarmentSheet } from "./prepareGarmentSheet";
import { prepareGarmentTouch } from "./prepareGarmentTouch";

function makeGrid(side: number, step: number, z: number): { positions: Float64Array; indices: number[] } {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let j: number = 0; j <= side; ++j)
    for (let i: number = 0; i <= side; ++i)
      positions.push(step * (i - side / 2), step * (j - side / 2), z);
  for (let j: number = 0; j < side; ++j)
    for (let i: number = 0; i < side; ++i) {
      const a: number = j * (side + 1) + i;
      indices.push(a, a + 1, a + side + 2, a, a + side + 2, a + side + 1);
    }
  return { positions: Float64Array.from(positions), indices };
}

describe("Garment settle early convergence and hierarchical start clearing", (): void => {
  test("prepareGarmentSettle exits early on an already-converged neutral cloth", (): void => {
    const skin = makeGrid(20, 0.02, 0);
    const cloth = makeGrid(4, 0.02, 0.003);
    const rawTouch = prepareGarmentTouch(prepareGarmentSheet(skin.indices, skin.positions.length / 3), skin.positions);
    let nearCalls: number = 0;
    const countedTouch = {
      ...rawTouch,
      near: (face: number, x: number, y: number, z: number, out: Float64Array): number => {
        ++nearCalls;
        return rawTouch.near(face, x, y, z, out);
      },
    };
    const flat: IAutoMovieVector2[] = cloth.indices.map((row) => ({
      x: cloth.positions[3 * row]!,
      y: cloth.positions[3 * row + 1]!,
    }));
    const settle = prepareGarmentSettle({
      chart: cloth.positions,
      indices: cloth.indices,
      flat,
      stretch: 0.5,
      held: [],
      ties: [],
      under: [{ touch: countedTouch, gap: 0.001, solid: true }],
    });
    nearCalls = 0;
    const positions = cloth.positions.slice();
    settle(positions);
    // Without early exit, 240/6 = 40 main looks + 8 finish looks = 48 passes (> 1500 near calls).
    // With early convergence exit, only 1 main look + 1 finish look run (< 250 near calls).
    assert.ok(nearCalls < 300, `expected early convergence exit (< 300 near calls), got ${nearCalls}`);
    for (let i: number = 0; i < positions.length; ++i)
      assert.ok(Math.abs(positions[i]! - cloth.positions[i]!) < 1e-12);
  });

  test("clearGarmentStart prunes clear sub-triangles hierarchically while lifting localized penetration", (): void => {
    // Large triangle of side 1.0 m above a small sphere of radius 0.05 m centered at (0.05, 0.05, -0.045).
    const points: (GarmentPoint | null)[] = [[0, 0, 0], [1, 0, 0], [0, 1, 0]];
    const faces: number[] = [0, 1, 2];
    let queries: number = 0;
    const surface = ([x, y, z]: GarmentPoint) => {
      ++queries;
      const dx = x - 0.05;
      const dy = y - 0.05;
      const dz = z + 0.045;
      const len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      const gap = len - 0.05;
      const nx = dx / len;
      const ny = dy / len;
      const nz = dz / len;
      return {
        gap,
        at: [0.05 + 0.05 * nx, 0.05 + 0.05 * ny, -0.045 + 0.05 * nz] as GarmentPoint,
        normal: [nx, ny, nz] as GarmentPoint,
        out: [nx, ny, nz] as GarmentPoint,
      };
    };
    clearGarmentStart(points, faces, [surface], 0.002);
    // Uniform grid for 1 m triangle at gap 0.002 would be split=125 -> ~8000 queries per round!
    // Hierarchical sphere pruning keeps queries well below 500 while clearing the bump.
    assert.ok(queries < 500, `expected hierarchical pruning (< 500 queries), got ${queries}`);
    assert.ok(points[0]![2] > 0.003, `expected corner near bump to lift, got z=${points[0]![2]}`);
  });
});
