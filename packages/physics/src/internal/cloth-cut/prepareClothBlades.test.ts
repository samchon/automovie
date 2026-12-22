import type { IAutoMovieGarmentTopology, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMoviePhysicsGarmentMotion as Motion } from "../../garment/AutoMoviePhysicsGarmentMotion";
import { labelClothIslands } from "./labelClothIslands";
import { prepareClothBlades } from "./prepareClothBlades";
import { prepareClothCut } from "./prepareClothCut";

const [SIDE, CELLS, STEPS]: [number, number, number] = [0.1, 5, 20];

/** Level squares of cloth, one above the other. */
function layers(heights: readonly number[]): { topology: IAutoMovieGarmentTopology; positions: Float64Array } {
  const flat: { x: number; y: number }[] = [];
  const panels: string[] = [];
  const indices: number[] = [];
  const positions: number[] = [];
  const row: number = CELLS + 1;
  for (const [layer, height] of heights.entries()) {
    const base: number = flat.length;
    for (let i: number = 0; i <= CELLS; ++i)
      for (let j: number = 0; j <= CELLS; ++j) {
        const [x, y] = [SIDE * i / CELLS, SIDE * j / CELLS];
        flat.push({ x, y });
        panels.push(String(layer));
        positions.push(x, height, y);
        if (i === CELLS || j === CELLS) continue;
        const a: number = base + row * i + j;
        indices.push(a, a + row, a + 1, a + 1, a + row, a + row + 1);
      }
  }
  return { positions: Float64Array.from(positions), topology: {
    flat, panels, indices, particles: flat.map((_, i) => i), masses: flat.map(() => 1), seams: [], rims: [],
  } };
}

/** Lead the cuts to a step. Return the pieces of the cloth and which cuts met nothing. */
function lead(cloth: ReturnType<typeof layers>, cuts: readonly Motion.ICut[], until: number = STEPS): { pieces: number; missed: string[]; changed: boolean } {
  const cutter = prepareClothCut(cloth.topology, 1);
  const blades = prepareClothBlades(cuts, cutter, SIDE / CELLS);
  // The cloth is held as it lies, so what is cut stays in place for the whole way.
  for (let step: number = 1; step <= until; ++step) blades.lead(step, step / STEPS, cloth.topology, cloth.positions);
  const changed: boolean = cutter.changed();
  return { changed, missed: blades.missed(), pieces: new Set(labelClothIslands(cutter.open().topology)).size };
}

/** An upright edge that goes along X from one place to another. */
function sword(from: number, to: number, low: number = -0.05, high: number = 0.05): Motion.IBladeCut {
  return { type: "blade", id: "sword", edges: Array.from({ length: STEPS + 1 }, (_, step) => {
    const x: number = from + (to - from) * step / STEPS;
    const z: number = 0.047 + 0.0002 * step;
    return [{ x, y: low, z }, { x, y: high, z }] as [IAutoMovieVector3, IAutoMovieVector3];
  }) };
}

test("a line is cut at an even speed, and is through at its end", () => {
  const line: Motion.ILineCut = { type: "line", id: "line", panel: "0", start: 0.25, end: 0.75,
    points: [{ x: -0.01, y: 0.043 }, { x: 0.052, y: 0.049 }, { x: 0.11, y: 0.041 }] };
  const cloth = layers([0]);
  assert.deepEqual(lead(cloth, [line], 5), { pieces: 1, missed: ["line"], changed: false });
  assert.deepEqual(lead(cloth, [line], 10), { pieces: 1, missed: [], changed: true });
  assert.deepEqual(lead(cloth, [line], 15), { pieces: 2, missed: [], changed: true });
});

test("a blade cuts every layer that its edge passes through and no other", () => {
  assert.deepEqual(lead(layers([0, 0.02]), [sword(-0.02, 0.12)]), { pieces: 4, missed: [], changed: true });
  assert.deepEqual(lead(layers([0, 0.02]), [sword(-0.02, 0.12, -0.05, 0.01)]), { pieces: 3, missed: [], changed: true });
  assert.deepEqual(lead(layers([0]), [sword(-0.02, 0.12, 0.01)]), { pieces: 1, missed: ["sword"], changed: false });
});

test("a blade that stops inside the cloth leaves it in one piece", () => {
  const cloth = layers([0]);
  assert.deepEqual(lead(cloth, [sword(-0.02, 0.06)]), { pieces: 1, missed: [], changed: true });
  // Taken out before the end of its way, it has cut no farther.
  const { edges } = sword(-0.02, 0.12);
  const drawn: Motion.IBladeCut = { type: "blade", id: "sword", edges: edges.map((edge, step) => step > 10 ? null : edge) };
  assert.deepEqual(lead(cloth, [drawn]), { pieces: 1, missed: [], changed: true });
});
