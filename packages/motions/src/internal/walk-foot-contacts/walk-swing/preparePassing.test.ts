import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { levelWalkFootPitch } from "../levelWalkFootPitch";
import { preparePassing } from "./preparePassing";

describe("walk-swing preparePassing", () => {
  const stance = {
    ankle: { x: 0, y: 0.08, z: 0 },
    rotation: levelWalkFootPitch(0, 0),
    toes: 0,
  };

  test("returns undefined when the chord does not pass the stance foot or already keeps step width", () => {
    const passLeft = preparePassing("left", 0.18);
    // Entire chord behind stance (a1 <= 0) or ahead of stance (a0 >= 0).
    assert.equal(passLeft({ x: 0.1, y: 0.08, z: -0.6 }, { x: 0.1, y: 0.08, z: -0.1 }, stance), undefined);
    assert.equal(passLeft({ x: 0.1, y: 0.08, z: 0.1 }, { x: 0.1, y: 0.08, z: 0.6 }, stance), undefined);
    // Straight walk keeping width 0.2 >= 0.18.
    assert.equal(passLeft({ x: 0.2, y: 0.08, z: -0.4 }, { x: 0.2, y: 0.08, z: 0.4 }, stance), undefined);
  });

  test("bows outward along the swinging side by short / sin^2(pi * at) when a curve chord cuts inward", () => {
    const width: number = 0.2;
    const passLeft = preparePassing("left", width);
    // Symmetric passing at u = 0.5 (sin^2(pi/2) = 1), chord at x = 0.08 is 0.12 short of 0.20.
    const bow = passLeft({ x: 0.08, y: 0.08, z: -0.4 }, { x: 0.08, y: 0.08, z: 0.4 }, stance);
    assert.ok(bow !== undefined);
    assert.ok(Math.abs(bow.x - 0.12) < 1e-12);
    assert.equal(bow.y, 0);
    assert.ok(Math.abs(bow.z) < 1e-12);

    // Right foot bows toward -X when facing 0 deg; asymmetric pass u = 0.25 -> sin^2(pi/4) = 0.5 -> 2 * short.
    const passRight = preparePassing("right", width);
    const rightBow = passRight({ x: -0.1, y: 0.08, z: -0.2 }, { x: -0.1, y: 0.08, z: 0.6 }, stance);
    assert.ok(rightBow !== undefined);
    assert.ok(Math.abs(rightBow.x - -0.2) < 1e-12);
  });
});
