import type { IAutoMovieGarmentFabric, IAutoMovieGarmentPattern, IAutoMovieGarmentTopology } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { closeGarmentSeams } from "./closeGarmentSeams";
import { openGarmentSeams } from "./openGarmentSeams";
import { writeGarmentSheet } from "./writeGarmentSheet";

/** Join the first corners of triangles that stand at stated places along `X` and have stated areas. */
function join(places: readonly number[], areas: readonly number[]): number {
  const joined: Float64Array = closeGarmentSeams({
    flat: areas.flatMap((area) => [{ x: 0, y: 0 }, { x: 2 * area, y: 0 }, { x: 0, y: 1 }]),
    indices: places.flatMap((_, k) => [3 * k, 3 * k + 1, 3 * k + 2]),
    particles: places.flatMap((_, k) => [0, 2 * k + 1, 2 * k + 2]),
    masses: new Array<number>(2 * places.length + 1).fill(1),
  }, places.flatMap((x) => [x, -x, 2 * x, 0, 0, 0, 0, 0, 0]));
  assert.ok(Math.abs(joined[1]! + joined[0]!) < 1e-12 && Math.abs(joined[2]! - 2 * joined[0]!) < 1e-12);
  return joined[0]!;
}

test("two equal pieces meet midway", (): void => {
  assert.equal(join([0, 1], [1, 1]), 0.5);
});

test("a corner of several pieces closes at their centre of mass", (): void => {
  assert.ok(Math.abs(join([0, 1, 10], [1, 1, 1]) - 11 / 3) < 1e-12);
  assert.ok(Math.abs(join([10, 0, 1], [1, 1, 1]) - 11 / 3) < 1e-12);
  assert.ok(Math.abs(join([0, 1, 10], [1, 2, 1]) - 3) < 1e-12);
});

test("opening and joining panels of different densities preserve their mass and centre", (): void => {
  const cloth: IAutoMovieGarmentFabric = {
    id: "light", density: 1, thickness: 0.001, warp: 200, weft: 200, shear: 20, bending: 1e-5, damping: 0.05,
  };
  const pattern: IAutoMovieGarmentPattern = { panels: [
    { id: "first", grain: { x: 0, y: 1 }, edges: [] },
    { id: "second", grain: { x: 0, y: 1 }, edges: [], fabric: { ...cloth, id: "heavy", density: 3 } },
  ] };
  for (const scale of [1, 100]) {
    // Two equal right triangles of area 1/2 share a corner. Their masses
    // are 1/2 and 3/2 kg at unit scale, and a third of each belongs there.
    const triangle = [{ x: 0, y: 0 }, { x: scale, y: 0 }, { x: 0, y: scale }];
    const topology: IAutoMovieGarmentTopology = {
      flat: [...triangle, ...triangle], panels: ["first", "first", "first", "second", "second", "second"],
      particles: [0, 1, 2, 0, 3, 4], indices: [0, 1, 2, 3, 4, 5], seams: [], rims: [],
      masses: [4, 1, 1, 3, 3].map((share) => share * scale * scale / 6),
    };
    const places: Float64Array = Float64Array.of(
      0, 0, 0, 1, 0, 0, 0, 1, 0, 0.004, 0, 0, 1.004, 0, 0, 0.004, 1, 0,
    ).map((value) => value * scale);
    const open = openGarmentSeams(topology, cloth.density, pattern);
    const total: number = open.topology.masses.reduce((sum, mass) => sum + mass, 0);
    assert.ok(Math.abs(total / (scale * scale) - 2) < 1e-12);
    const sheet = writeGarmentSheet({ pattern }, open.topology, cloth, places, "cloth", open.topology.particles, []);
    assert.ok(Math.abs(sheet.density - 1) < 1e-12);
    const joined: Float64Array = closeGarmentSeams(topology, places, open.weights);
    assert.ok(Math.abs(joined[0]! / scale - 0.003) < 1e-12);
  }
});
