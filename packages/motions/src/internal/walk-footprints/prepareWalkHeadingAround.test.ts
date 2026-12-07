import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareWalkHeadingAround } from "./prepareWalkHeadingAround";

describe("prepareWalkHeadingAround", () => {
  test("pivots the stepping foot to its own lateral side across the new facing at exact gap", () => {
    const aroundLeft = prepareWalkHeadingAround("left", 0.12);
    const aroundRight = prepareWalkHeadingAround("right", 0.12);
    const stance = { point: { x: 1, y: 0.08, z: 2 }, lateral: -0.08 };
    const gap: number = 0.2;

    // Facing 0 deg (+Z): body left is +X.
    const leftAt0 = aroundLeft(stance, 0, 0.09);
    assert.ok(Math.abs(leftAt0.x - (1 + gap)) < 1e-12);
    assert.equal(leftAt0.y, 0.09);
    assert.ok(Math.abs(leftAt0.z - 2) < 1e-12);

    // Facing 90 deg (+X): body left is -Z, body right is +Z.
    const rightAt90 = aroundRight(stance, 90, 0.09);
    assert.ok(Math.abs(rightAt90.x - 1) < 1e-12);
    assert.equal(rightAt90.y, 0.09);
    assert.ok(Math.abs(rightAt90.z - (2 + gap)) < 1e-12);
  });
});
