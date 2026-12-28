import assert from "node:assert/strict";
import { test } from "vitest";

import { fabric, flat, patch } from "../test/garmentPatch";
import { prepareCarriedSheet } from "./prepareCarriedSheet";
import { prepareGarmentFaceLimit } from "./prepareGarmentFaceLimit";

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
