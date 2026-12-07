import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareWalkHeadingAbout } from "./prepareWalkHeadingAbout";
import { walkHeadingStep } from "./walkHeadingStep";

describe("prepareWalkHeadingAbout", () => {
  test("caps each alternating footfall turn by walkHeadingStep while keeping the closing pair exact", () => {
    const about = prepareWalkHeadingAbout(2);
    const limit: number = walkHeadingStep(270);
    // Five alternating footfalls asking 270 deg from 0 deg; last 2 are kept exact.
    const facings: number[] = about([270, 270, 270, 270, 270], "left", { left: 0, right: 0 }, 0);
    assert.deepEqual(facings, [limit, limit, 2 * limit, 270, 270]);
  });

  test("tracks each foot from its own previous facing and wraps start angles near the starting yaw", () => {
    const about = prepareWalkHeadingAbout(1);
    const limit: number = walkHeadingStep(90);
    // Start left at 350 (-10 wrapped about 0), right at 10; asking -90 deg.
    const facings: number[] = about([-90, -90, -90], "left", { left: 350, right: 10 }, 0);
    assert.equal(facings[0], -10 - Math.min(80, limit));
    assert.equal(facings[1], 10 - Math.min(100, limit));
    assert.equal(facings[2], -90);
  });

  test("leaves footfalls already within the per-step limit unchanged", () => {
    const about = prepareWalkHeadingAbout(0);
    const facings: number[] = about([10, 15, 20], "right", { left: 0, right: 0 }, 0);
    assert.deepEqual(facings, [10, 15, 20]);
  });
});
