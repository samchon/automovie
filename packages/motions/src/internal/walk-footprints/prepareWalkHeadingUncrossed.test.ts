import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareWalkHeadingUncrossed } from "./prepareWalkHeadingUncrossed";

describe("prepareWalkHeadingUncrossed", () => {
  const uncrossed = prepareWalkHeadingUncrossed(0.1);
  const ankles = {
    left: { x: 0.1, y: 0.08, z: 0 },
    right: { x: -0.1, y: 0.08, z: 0 },
  };
  const facings = { left: 0, right: 0 };

  test("keeps the behind foot when stepping straight ahead without crossing", () => {
    assert.equal(uncrossed("left", ankles, facings, { x: 0, y: 0, z: 0.5 }, 0), "left");
    assert.equal(uncrossed("right", ankles, facings, { x: 0, y: 0, z: 0.5 }, 0), "right");
  });

  test("switches lead to the turning-side foot when the behind foot would cross past the stance line", () => {
    // Turning sharply right (-90 deg, toward -X): left foot landing at x = -0.5 crosses right foot's line (x = -0.1).
    assert.equal(uncrossed("left", ankles, facings, { x: -0.5, y: 0, z: 0 }, -90), "right");
    // Turning sharply left (+90 deg, toward +X): right foot landing at x = +0.5 crosses left foot's line (x = +0.1).
    assert.equal(uncrossed("right", ankles, facings, { x: 0.5, y: 0, z: 0 }, 90), "left");
  });
});
