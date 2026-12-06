import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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
});
