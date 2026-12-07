import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { shares } from "./shares";

describe("shares", () => {
  test("shares a channel both claim", () => {
    assert.equal(shares({ channels: ["leftArm"] }, { channels: ["leftArm", "head"] }), true);
  });

  test("shares no channel between disjoint claims", () => {
    assert.equal(shares({ channels: ["leftArm"] }, { channels: ["rightArm"] }), false);
  });

  test("answers the same in either order", () => {
    const a = { channels: ["leftHand"] as const };
    const b = { channels: ["rightLeg", "leftHand"] as const };
    assert.equal(shares(a, b), shares(b, a));
  });
});
