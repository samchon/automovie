import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { shares } from "./shares";

test("shares", async (t) => {
  await t.test("shares a channel both claim", () => {
    assert.equal(shares({ channels: ["leftArm"] }, { channels: ["leftArm", "head"] }), true);
  });

  await t.test("shares no channel between disjoint claims", () => {
    assert.equal(shares({ channels: ["leftArm"] }, { channels: ["rightArm"] }), false);
  });

  await t.test("answers the same in either order", () => {
    const a = { channels: ["leftHand"] as const };
    const b = { channels: ["rightLeg", "leftHand"] as const };
    assert.equal(shares(a, b), shares(b, a));
  });
});
