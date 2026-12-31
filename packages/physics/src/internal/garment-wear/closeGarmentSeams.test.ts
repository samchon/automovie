import type { IAutoMovieGarmentFabric, IAutoMovieGarmentPattern, IAutoMovieGarmentTopology } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import { createState } from "../loose-simulation/createState";
import { layStart } from "../loose-simulation/layStart";
import { listPierced } from "../loose-simulation/listPierced";
import { prepareLoose } from "../loose-simulation/prepareLoose";
import { prepareSpan } from "../loose-simulation/prepareSpan";
import { closeGarmentSeams } from "./closeGarmentSeams";
import { measureGarmentOpening } from "./measureGarmentOpening";
import { openGarmentSeams } from "./openGarmentSeams";
import { prepareGarmentClearance } from "./prepareGarmentClearance";
import { requestGarment } from "./requestGarment";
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

test("the widest opening of a three-way seam does not depend on its first copy", (): void => {
  const panels = ["a", "b", "c"].map((id) => ({ id, grain: { x: 1, y: 0 }, edges: [] }));
  const topology: IAutoMovieGarmentTopology = {
    flat: panels.flatMap(() => [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }]),
    indices: panels.flatMap((_, i) => [3 * i, 3 * i + 1, 3 * i + 2]),
    particles: [0, 1, 2, 0, 3, 4, 0, 5, 6],
    panels: panels.flatMap(({ id }) => [id, id, id]),
    masses: [3, 1, 1, 1, 1, 1, 1].map((v) => v / 6),
    seams: [
      { id: "first", a: [0], b: [3], notches: [null] },
      { id: "second", a: [3], b: [6], notches: [null] },
    ],
    rims: [],
  };
  const open = openGarmentSeams(topology, 1, { panels });
  const widths: number[] = [];
  for (const order of [[-1, 0, 1], [0, -1, 1], [1, 0, -1]]) {
    const laid = order.flatMap((sign) => {
      const x: number = 0.003 * sign;
      return [x, 0, 0, x + 1, 0, 0, x, 1, 0];
    });
    const joined = closeGarmentSeams(topology, laid, open.weights);
    assert.ok(Math.abs(joined[0]!) < 1e-12);
    const opening = measureGarmentOpening(open.topology, open.stitches, laid)!;
    widths.push(opening.gap);
  }
  // Direct welding across a 4 mm allowance would miss the outermost copies.
  assert.ok(widths.every((gap) => Math.abs(gap - 0.006) < 1e-12), String(widths));
});

test("opening and joining panels of different densities preserve their mass and centre", (): void => {
  const cloth: IAutoMovieGarmentFabric = {
    id: "light", density: 1, thickness: 0.001, warp: 200, weft: 200, shear: 20, bending: 1e-5, damping: 0.05, friction: 0.5,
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

test("a weighted join can move an edge from contact to a strict crossing before gravity acts", (): void => {
  const cloth: IAutoMovieGarmentFabric = {
    id: "base", density: 1, thickness: 0.001, warp: 80, weft: 40, shear: 5, bending: 0.002, damping: 0, friction: 0.5,
  };
  const pattern: IAutoMovieGarmentPattern = { panels: [
    { id: "floor", grain: { x: 0, y: 1 }, edges: [] },
    { id: "flap", grain: { x: 0, y: 1 }, edges: [] },
    { id: "tab", grain: { x: 0, y: 1 }, edges: [], fabric: { ...cloth, id: "heavy", density: 3 } },
  ] };
  const chart = [{ x: 0, y: 0 }, { x: 0.25, y: 0 }, { x: 0, y: 0.25 }];
  const sewn: IAutoMovieGarmentTopology = {
    flat: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }, ...chart, ...chart],
    panels: pattern.panels.flatMap(({ id }) => [id, id, id]),
    particles: [0, 1, 2, 3, 4, 5, 3, 6, 7],
    indices: [0, 1, 2, 3, 4, 5, 6, 7, 8],
    masses: [16, 16, 16, 4, 1, 1, 3, 3].map((share) => share / 96),
    seams: [{ id: "joint", a: [3], b: [6], notches: [null] }], rims: [],
  };
  const zero = { x: 0, y: 0, z: 0 };
  const open = openGarmentSeams(sewn, cloth.density, pattern);
  function check(topology: IAutoMovieGarmentTopology, pose: Float64Array, expected: number): void {
    const indices = topology.indices.map((draw) => topology.particles[draw]!);
    const checked = prepareGarmentClearance({
      support: { wearer: { positions: [], indices: [], joints: {} }, clearance: 0.001, fabric: cloth },
      under: [], indices, count: pose.length / 3,
    });
    assert.ok(checked.success);
    const readings = (checked.value(pose) ?? []).filter(({ reason }) => reason.includes("go through each other in"));
    assert.deepEqual(readings.map(({ value }) => value), expected ? [[0, expected]] : []);
    const sheet = writeGarmentSheet(
      { pattern }, topology, cloth,
      topology.particles.flatMap((p) => [...pose.subarray(3 * p, 3 * p + 3)]),
      "joined", topology.masses.map((_, i) => i), [],
    );
    const one = prepareLoose(createFindingReport("join"), requestGarment(sheet, cloth.thickness, [], [], [], zero, 0.5));
    const initial = createState(one, layStart(one, 0), 0, one.rest);
    const span = prepareSpan(one, 0, 1 / 60, initial);
    const hits = listPierced(one, span.meshes!.crosses, pose);
    assert.equal(hits.length, expected);
    if (!expected) return;
    assert.deepEqual(hits.map(({ points }) => points), [[3, 4, 0, 1, 2], [3, 5, 0, 1, 2]]);
    for (const { points, shares } of hits) {
      for (let axis: number = 0; axis < 3; ++axis) {
        const error: number = points.reduce((v, p, i) => v + shares[i]! * pose[3 * p + axis]!, 0);
        assert.ok(Math.abs(error) < 1e-12);
      }
    }
  }
  for (const side of [-1, 1]) {
    const placed = Float64Array.of(
      0, 0, 0, 1, 0, 0, 0, 1, 0,
      0.25, 0, -0.125, 0.25, 0, 0.125, 0.5, 0, 0.125,
      0.25, side / 8, -0.125, 0.25, side * 3 / 8, -0.125, 0.5, side / 8, -0.125,
    );
    check(open.topology, placed, 0);
    const welded: Float64Array = closeGarmentSeams(sewn, placed, open.weights);
    assert.ok(Math.abs(welded[10]! - side * 3 / 32) < 1e-12);
    check(sewn, welded, side > 0 ? 2 : 0);
    check(sewn, Float64Array.from(Float32Array.from(welded)), side > 0 ? 2 : 0);
  }
});
