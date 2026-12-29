import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsSheetMechanics as Sheet } from "./AutoMoviePhysicsSheetMechanics";

test("reads each panel area once and matches fresh sizing after a panel edit and restore", () => {
  for (const count of [8, 16]) {
    let reads = 0;
    let area = 1;
    const forms = Array.from({ length: count }, () => ({
      get area() { ++reads; return area; },
    }));
    const sheet = { mass: count, carried: 0, forms, gravity: 10, bend: 10 };
    for (area of [1, 8, 1]) {
      reads = 0;
      const length = Sheet.cellLength(sheet);
      assert.equal(reads, count);
      assert.equal(length, area === 1 ? 0.5 : 1);
      assert.equal(length, Sheet.cellLength({ ...sheet, forms: forms.map(() => ({ area })) }));
    }
  }
});

test("restores density after changing and collapsing the same rest triangle", () => {
  const points = [{ x: 0, y: 0, z: 0 }, { x: 4, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }];
  const sheet = { mass: 1, spread: 1, points, triangles: Uint32Array.of(0, 1, 2) };
  for (const height of [1, 2, 0, 1]) {
    points[2]!.y = height;
    const fresh = structuredClone(sheet);
    if (height === 0) {
      assert.throws(() => Sheet.density(sheet), RangeError);
      assert.throws(() => Sheet.density(fresh), RangeError);
    } else {
      assert.equal(Sheet.density(sheet), 1 / height);
      assert.equal(Sheet.density(sheet), Sheet.density(fresh));
    }
  }
});

test("rejects invalid panel loads and zero triangulated area", () => {
  const sheet = { mass: 1, carried: 0, forms: [{ area: 1 }], gravity: 10, bend: 1 };
  for (const invalid of [{ mass: -1 }, { carried: -1 }, { bend: -1 }, { gravity: 0 }, { forms: [{ area: 0 }] }])
    assert.throws(() => Sheet.cellLength({ ...sheet, ...invalid }), RangeError);
  assert.throws(() => Sheet.density({
    mass: 1, spread: 0, points: [], triangles: new Uint32Array(0),
  }), RangeError);
});

test("all loads set the bending length but only distributed loads add to areal density", () => {
  const mass: number = 1;
  assert.equal(Sheet.cellLength({
    mass, carried: 3, forms: [{ area: 0.5 }, { area: 1.5 }], gravity: 10, bend: 20,
  }), 0.5);
  assert.equal(Sheet.density({
    mass,
    spread: 0.5,
    points: [{ x: 0, y: 0, z: 0 }, { x: 4, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }],
    triangles: Uint32Array.of(0, 1, 2),
  }), 0.75);
});
