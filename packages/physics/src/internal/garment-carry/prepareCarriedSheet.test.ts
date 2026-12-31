import assert from "node:assert/strict";
import { test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import { requestGarment } from "../garment-wear/requestGarment";
import { writeGarmentSheet } from "../garment-wear/writeGarmentSheet";
import { prepareLoose } from "../loose-simulation/prepareLoose";
import { prepareSheetLayout } from "../loose-simulation/prepareSheetLayout";
import { prepareSheetRelaxing } from "../loose-simulation/prepareSheetRelaxing";
import { fabric, flat, patch } from "../test/garmentPatch";
import { prepareCarriedSheet } from "./prepareCarriedSheet";
import { prepareGarmentFaceLimit } from "./prepareGarmentFaceLimit";

/**
 * A panel held at its four corners has one rest shape whatever steps lead there. The carried path and the sheet that
 * the loose simulation prepares from the dressed declaration have to reach the same one.
 */
test("the same panel comes to rest alike where it is carried and where it is simulated freely", (): void => {
  const topology = patch.topology!;
  const { indices } = topology;
  const held = [0, 1, 2, 3];
  // The panel stands upright, so that its grain lies in its own plane.
  const rest = Float64Array.from(flat.flatMap(({ x, y }) => [x, y, 0]));
  const cloth = writeGarmentSheet(patch, topology, fabric, rest, patch.name, topology.particles, []);
  // One corner is drawn out along both axes and the middle is left to find its place.
  const pose = rest.slice();
  pose[6] = 1.06 * rest[6]!;
  pose[7] = 1.02 * rest[7]!;

  function comeToRest(places: Float64Array, step: () => void): void {
    let moved = Infinity;
    for (let call = 0; call < 2000 && moved > 1e-10; ++call) {
      const before = places.slice();
      step();
      moved = places.reduce((most, value, k) => Math.max(most, Math.abs(value - before[k]!)), 0);
    }
    assert.ok(moved <= 1e-10, String(moved));
  }

  const sides = Uint32Array.from(indices.flatMap((p, k) => [p, indices[k - k % 3 + (k + 1) % 3]!]));
  const sheet = prepareCarriedSheet({
    fabric, indices, flat: indices.map((p) => flat[p]!), thread: cloth.thread, held, ties: [],
  }, rest, sides);
  assert.deepEqual(sheet.errors, []);
  const carried = pose.slice();
  const move = sheet.begin(pose.slice(), Array.from({ length: indices.length / 3 }, () => null));
  comeToRest(carried, () => void move(carried, []));

  const one = prepareLoose(
    createFindingReport("comparison"),
    requestGarment(cloth, fabric.thickness, [], [], [], { x: 0, y: 0, z: 0 }, fabric.friction, 0.5),
  );
  const prepared = one.meshes!.sheets[0]!;
  const masses = one.masses.slice();
  for (const point of held) masses[point] = 0;
  const nodes = Int32Array.from({ length: flat.length }, (_, p) => p);
  const solve = prepareSheetRelaxing(
    prepareSheetLayout(prepared.sheet, prepared.fabrics, nodes, flat.length),
    masses,
    [0, 0, 0],
  );
  const levels = new Float64Array(4 * flat.length);
  const speeds = new Float64Array(3 * flat.length);
  const free = pose.slice();
  comeToRest(free, () => {
    solve.look(free, free);
    solve.pace(speeds, 0.02);
    if (solve.descend(free, { levels, gaps: [] }).accepted) solve.press(free);
  });

  // The middle follows the drawn corner, so that the comparison reads the stiffness of the cloth.
  assert.ok(Math.hypot(carried[12]! - pose[12]!, carried[13]! - pose[13]!) > 1e-4);
  for (const [k, value] of carried.entries())
    assert.ok(Math.abs(value - free[k]!) < 1e-6, `${k}: ${value} carried, ${free[k]} free`);
});

test("unchanged and changed poses share neighbours but start with independent forces and factors", (): void => {
  const { indices } = patch.topology!;
  const sides = Uint32Array.from(indices.flatMap((p, k) => [p, indices[k - k % 3 + (k + 1) % 3]!]));
  const rest = Float64Array.from(flat.flatMap(({ x, y }) => [x, y, 0]));
  const limits = Array.from({ length: indices.length / 3 }, (_, f) => {
    const corners = [indices[3 * f]!, indices[3 * f + 1]!, indices[3 * f + 2]!] as const;
    return prepareGarmentFaceLimit(rest, corners, [flat[corners[0]]!, flat[corners[1]]!, flat[corners[2]]!], 0.5);
  });
  const prepare = () => prepareCarriedSheet({
    fabric, indices, flat: indices.map((p) => flat[p]!), held: [0], ties: [[1, 3]],
  }, rest, sides);
  const wall = {
    planes: Float64Array.from(flat.flatMap(() => [0, 0, 1, 0])),
    on: new Uint8Array(flat.length).fill(1), gaps: new Float64Array(flat.length).fill(0.001),
  };
  function run(sheet: ReturnType<typeof prepare>, changed: boolean) {
    const pose = rest.map((v, k) => k % 3 === 0 ? v * (changed ? 0.8 : 1.1) : v);
    if (changed) pose[14] = 0.01;
    const move = sheet.begin(pose.slice(), limits);
    const first = move(pose, changed ? [wall] : []);
    const second = move(pose, []);
    return { pose, first, second, errors: sheet.errors };
  }
  const expected = [run(prepare(), false), run(prepare(), true)];
  const counts: number[][] = [];
  for (const count of [4, 8]) {
    const sheet = prepare();
    const sets: Set<unknown>[] = [];
    const add = Set.prototype.add;
    const reads: number[] = [];
    const actual = [];
    try {
      Set.prototype.add = function <T>(this: Set<T>, value: T): Set<T> {
        if (!sets.includes(this)) sets.push(this);
        return add.call(this, value);
      };
      for (let i = 0; i < count; ++i) {
        actual.push(run(sheet, i % 4 >= 2));
        reads.push(sets.length);
      }
    } finally {
      Set.prototype.add = add;
    }
    for (const [i, result] of actual.entries()) assert.deepEqual(result, expected[i % 4 >= 2 ? 1 : 0]);
    // One neighbourhood per point for slots and one for elimination, plus one per bent face.
    assert.ok(reads[0]! <= 2 * flat.length + indices.length / 3, JSON.stringify(reads));
    counts.push(reads);
  }
  assert.deepEqual(counts, counts.map((reads) => reads.map(() => reads[0])));
});

/**
 * A strip of 8 free cells whose far end is raised, as a beam without load between its ends (Timoshenko, Strength of
 * Materials I): with a clamp its middle stands at 5/16 of the rise, and where it turns freely at 1/2 of it.
 *
 * A clamp of `B / h`, half as stiff as the bend of half a cell, would turn by `3 rise h / (2 L²)` and raise the middle by a
 * further 3/16 of that over the length `L = 8 h`.
 */
test.each([
  { name: "a column held beside the edge clamps the strip", held: [0, 1, 9], ties: [], middle: 5 / 16 },
  { name: "a column sewn beside the edge leaves it free to turn", held: [1, 9], ties: [[0, 1]], middle: 1 / 2 },
])("$name", ({ held, ties, middle }): void => {
  const [columns, rows, cell]: [number, number, number] = [10, 5, 0.01];
  const length = 8 * cell;
  const rise = length / 1000;
  const spread = (column: number): number[] => Array.from({ length: rows }, (_, row) => columns * row + column);
  const points = Array.from({ length: columns * rows }, (_, i) =>
    ({ x: cell * (i % columns), y: cell * Math.floor(i / columns) }));
  const indices = points.flatMap((_, i) => i % columns === columns - 1 || i >= columns * (rows - 1)
    ? []
    : [i, i + 1, i + columns + 1, i, i + columns + 1, i + columns]);
  const sides = Uint32Array.from(indices.flatMap((p, k) => [p, indices[k - k % 3 + (k + 1) % 3]!]));
  const rest = Float64Array.from(points.flatMap(({ x, y }) => [x, y, 0]));
  const sheet = prepareCarriedSheet({
    indices, flat: indices.map((p) => points[p]!), held: held.flatMap(spread),
    ties: ties.flatMap(([a, b]) => spread(a!).map((point, row) => [point, spread(b!)[row]!] as const)),
    // Stiff enough to settle in few steps, and still far softer than the threads over this rise.
    fabric: { ...fabric, damping: 0, bending: fabric.warp * length * length / 100 },
  }, rest, sides);
  assert.deepEqual(sheet.errors, []);
  const pose = rest.slice();
  for (const point of spread(columns - 1)) pose[3 * point + 2] = rise;
  const move = sheet.begin(pose.slice(), Array.from({ length: indices.length / 3 }, () => null));
  let moved = Infinity;
  for (let call = 0; call < 200 && moved > rise / 1e6; ++call) {
    const before = pose.slice();
    move(pose, []);
    moved = pose.reduce((most, value, k) => Math.max(most, Math.abs(value - before[k]!)), 0);
  }
  assert.ok(moved <= rise / 1e6, String(moved));
  const half = ((3 / 16) * (3 / 2)) / 8 / 2;
  for (const point of spread(5)) {
    const stands = pose[3 * point + 2]! / rise;
    assert.ok(Math.abs(stands - middle) < half, `${stands} instead of ${middle}`);
  }
});

test("sewn ends that coincide in a pose part along the way in which they lie at rest", () => {
  const cell = 0.05;
  // Two squares, the second one two cells along both axes from the first.
  const points = [0, 2].flatMap((at) => [[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) =>
    ({ x: cell * (at + x!), y: cell * (at + y!) })));
  const indices = [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7];
  const sides = Uint32Array.from([
    ...indices.flatMap((p, k) => [p, indices[k - k % 3 + (k + 1) % 3]!]), 2, 4,
  ]);
  const rest = Float64Array.from(points.flatMap(({ x, y }) => [x, y, 0]));
  const sheet = prepareCarriedSheet({
    fabric, indices, flat: indices.map((p) => points[p]!), held: [], ties: [[2, 4]],
  }, rest, sides);
  assert.deepEqual(sheet.errors, []);
  // Each square keeps its shape, and the second one moves until the sewn corners coincide.
  const pose = rest.map((v, k) => (k >= 12 && k % 3 !== 2 ? v - cell : v));
  assert.deepEqual([...pose.slice(12, 15)], [...pose.slice(6, 9)]);
  const move = sheet.begin(pose.slice(), Array.from({ length: indices.length / 3 }, () => null));
  move(pose, []);
  // At rest the first end lies toward negative x and negative y of the second one.
  assert.ok(pose[6]! < pose[12]!, `${pose[6]} against ${pose[12]}`);
  assert.ok(pose[7]! < pose[13]!, `${pose[7]} against ${pose[13]}`);
  assert.ok(Math.abs(pose[8]! - pose[14]!) < 1e-9);
});

test("rescaling a strip preserves its sheet work and recovery", () => {
  for (const count of [8, 16]) {
    const steps: number[] = [];
    const work: number[] = [];
    for (const length of [1 / 4, 1 / 256]) {
      const indices = Array.from({ length: count - 1 }, (_, i) =>
        [i, i + 1, i + count + 1, i, i + count + 1, i + count]).flat();
      const sides = Uint32Array.from(indices.flatMap((p, k) =>
        [p, indices[k - k % 3 + (k + 1) % 3]!]));
      const points = Array.from({ length: 2 * count }, (_, i) =>
        ({ x: length * (i % count), y: length * Math.floor(i / count) }));
      const rest = Float64Array.from(points.flatMap(({ x, y }) => [x, y, 0]));
      const sheet = prepareCarriedSheet({
        indices, flat: indices.map((p) => points[p]!), held: [], ties: [],
        fabric: { ...fabric, thickness: length / 100, bending: fabric.bending * length * length },
      }, rest, sides);
      assert.deepEqual(sheet.errors, []);
      const pose = rest.map((value, k) => k % 3 === 0 ? value * 1.25 : value);
      const move = sheet.begin(pose.slice(), Array.from({ length: indices.length / 3 }, () => null));
      const recovered = () => pose[3 * (count - 1)]! - pose[0]! < (count - 1) * length * 1.2;
      let calls = 0, turns = 0;
      while (!recovered() && calls < 10) {
        turns += move(pose, []).turns;
        ++calls;
      }
      assert.ok(recovered());
      steps.push(calls);
      work.push(turns);
    }
    assert.ok(steps[0]! > 0 && steps[0]! <= 10);
    assert.equal(steps[0], steps[1]);
    assert.ok(work[0]! > 0);
    assert.equal(work[0], work[1]);
  }
});
