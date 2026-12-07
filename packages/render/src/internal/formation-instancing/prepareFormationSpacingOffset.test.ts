import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { prepareFormationSpacingOffset } from "./prepareFormationSpacingOffset";

function near(actual: THREE.Vector3, expected: readonly [number, number, number]): void {
  const [x, y, z] = expected;
  assert.ok(
    Math.abs(actual.x - x) < 1e-12 && Math.abs(actual.y - y) < 1e-12 && Math.abs(actual.z - z) < 1e-12,
    `${actual.toArray()} vs ${expected}`,
  );
}

describe("prepareFormationSpacingOffset", (): void => {
  const anchor = { x: 10, y: 1, z: 5 };

  test("returns the anchor-relative offset at unit spacing", (): void => {
    const offset: THREE.Vector3 = prepareFormationSpacingOffset(anchor, 0)({ lateral: 1, depth: 1 })({
      x: 11,
      y: 4,
      z: 7,
    });
    assert.deepEqual(offset.toArray(), [1, 3, 2]);
  });

  test("scales lateral along the unit's x and depth along its z, turned by the base heading", (): void => {
    const spacing = { lateral: 2, depth: 3 };
    near(prepareFormationSpacingOffset(anchor, 0)(spacing)({ x: 11, y: 4, z: 7 }), [2, 3, 6]);
    // A quarter turn carries the unit's x onto world -z and its z onto world x:
    // world (1, 2) is unit (-2, 1), spaced to (-4, 3), turned back to (3, 4).
    near(prepareFormationSpacingOffset(anchor, 90)(spacing)({ x: 11, y: 4, z: 7 }), [3, 3, 4]);
  });

  test("gives each call a fresh vector", (): void => {
    const place = prepareFormationSpacingOffset(anchor, 0)({ lateral: 1, depth: 1 });
    const point = { x: 10, y: 1, z: 5 };
    assert.notEqual(place(point), place(point));
  });

  test("reuses a caller target bit-exactly without leaking private scratch across degenerate and interleaved reads", (): void => {
    const forSpacing = prepareFormationSpacingOffset(anchor, 37.5);
    const wide = forSpacing({ lateral: 2.5, depth: 1.75 });
    const zero = forSpacing({ lateral: 0, depth: 0 });
    const unit = forSpacing({ lateral: 1, depth: 1 });
    const scratch: THREE.Vector3 = new THREE.Vector3(999, -999, 999);
    const sequence = [
      [wide, { x: 1100, y: -42.5, z: -850 }],
      [zero, { x: 10, y: 1, z: 5 }],
      [unit, { x: 10, y: 1, z: 5 }],
      [wide, { x: 12.25, y: 3.5, z: 8.75 }],
      [unit, { x: 7.5, y: -2, z: 14.25 }],
      [zero, { x: -50, y: 10, z: 20 }],
      [wide, { x: 1100, y: -42.5, z: -850 }],
    ] as const;

    for (const [place, point] of sequence) {
      const allocated: THREE.Vector3 = place(point);
      const reused: THREE.Vector3 = place(point, scratch);
      assert.equal(reused, scratch, "must return the exact target Vector3 instance");
      assert.ok(Object.is(reused.x, allocated.x), `x mismatch: ${reused.x} vs ${allocated.x}`);
      assert.ok(Object.is(reused.y, allocated.y), `y mismatch: ${reused.y} vs ${allocated.y}`);
      assert.ok(Object.is(reused.z, allocated.z), `z mismatch: ${reused.z} vs ${allocated.z}`);
    }
  });
});
