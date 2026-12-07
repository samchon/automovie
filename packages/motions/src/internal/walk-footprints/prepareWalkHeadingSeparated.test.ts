import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareWalkHeadingSeparated } from "./prepareWalkHeadingSeparated";

describe("prepareWalkHeadingSeparated", () => {
  test("returns the point unchanged when there is no other foot or separation already meets the gap", () => {
    const sepLeft = prepareWalkHeadingSeparated("left", 0.1);
    const point = { x: 0.3, y: 0.08, z: 1 };
    assert.equal(sepLeft(point, undefined, 0), point);
    const other = { point: { x: 0, y: 0.08, z: 1 }, lateral: -0.1 };
    assert.equal(sepLeft(point, other, 0), point);
  });

  test("shifts a crossing footprint along the facing lateral axis to preserve the exact minimum gap", () => {
    const sepLeft = prepareWalkHeadingSeparated("left", 0.1);
    const other = { point: { x: 0, y: 0.08, z: 1 }, lateral: 0.1 };
    // Facing 0 deg: left is +X, minimum gap is 0.2; landing at x = -0.05 shifts to x = +0.2.
    const clamped = sepLeft({ x: -0.05, y: 0.07, z: 1.4 }, other, 0);
    assert.ok(Math.abs(clamped.x - 0.2) < 1e-12);
    assert.equal(clamped.y, 0.07);
    assert.ok(Math.abs(clamped.z - 1.4) < 1e-12);

    // Facing 90 deg (+X): right is +Z; right foot at z = 0.9 must move to z = 1.2.
    const sepRight = prepareWalkHeadingSeparated("right", 0.1);
    const clampedRight = sepRight({ x: 0.5, y: 0.07, z: 0.9 }, other, 90);
    assert.ok(Math.abs(clampedRight.x - 0.5) < 1e-12);
    assert.ok(Math.abs(clampedRight.z - 1.2) < 1e-12);
  });
});
