import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { nearestInDisc } from "./nearestInDisc";

describe("nearestInDisc", () => {
  test("keeps the origin when the disc holds it", () => {
    assert.deepEqual(nearestInDisc({ center: { x: 0.3, y: 0, z: 0.4 }, radius: 0.5 }), { x: 0, y: 0, z: 0 });
  });

  test("moves the origin to the rim along the centre's direction", () => {
    // The centre lies 5 away; the rim's nearest point lies 5 − 3 = 2 along it.
    const point = nearestInDisc({ center: { x: 3, y: 0, z: 4 }, radius: 3 });
    assert.ok(Math.abs(point.x - 1.2) < 1e-15);
    assert.ok(Math.abs(point.z - 1.6) < 1e-15);
    assert.equal(point.y, 0);
  });
});
