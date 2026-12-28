import assert from "node:assert/strict";
import { test } from "vitest";

import { fabric } from "../test/garmentPatch";
import { prepareCarriedSheet } from "./prepareCarriedSheet";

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
