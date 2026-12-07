import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareWalkHeadingOpening } from "./prepareWalkHeadingOpening";
import { walkHeadingStep } from "./walkHeadingStep";

describe("prepareWalkHeadingOpening", () => {
  test("returns 0 when both feet can reach the heading on their first swing without a step turn", () => {
    const opening = prepareWalkHeadingOpening(20);
    const limit: number = walkHeadingStep(40);
    assert.equal(opening(Math.min(40, limit), "left", { left: 0, right: 0 }, 0, false), 0);
  });

  test("forces in-place opening steps when stepped is true even if one swing reaches the heading", () => {
    const opening = prepareWalkHeadingOpening(20);
    // 40 deg exceeds twist=20 for both feet, so both must step in place (2 footfalls).
    assert.equal(opening(40, "left", { left: 0, right: 0 }, 0, true), 2);
  });

  test("alternates feet by walkHeadingStep until both lie within twist of the target heading", () => {
    const opening = prepareWalkHeadingOpening(15);
    const limit: number = walkHeadingStep(180);
    const stepsPerFoot: number = Math.ceil((180 - 15) / limit);
    assert.equal(opening(180, "left", { left: 0, right: 0 }, 0, false), 2 * stepsPerFoot);
  });
});
