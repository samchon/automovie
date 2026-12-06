import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { HANDSHAKE_OFFER_EXTENDED } from "./HANDSHAKE_OFFER_EXTENDED";
import { readHandshakeReach } from "./readHandshakeReach";

describe("readHandshakeReach", () => {
  test("measures shoulder to palm across an elbow flexed by the extended offer angle", () => {
    const flexion: number = (HANDSHAKE_OFFER_EXTENDED * Math.PI) / 180;
    for (const [upper, lower] of [
      [0.3, 0.35],
      [0.28, 0.42],
    ] as const) {
      // The upper arm along +X, the forearm turned from it by the flexion.
      const palm = { x: upper + lower * Math.cos(flexion), y: lower * Math.sin(flexion) };
      assert.ok(Math.abs(readHandshakeReach(upper, lower) - Math.hypot(palm.x, palm.y)) < 1e-12, `${upper}:${lower}`);
    }
  });

  test("lies between the segments' difference and their sum, and is symmetric in them", () => {
    const reach: number = readHandshakeReach(0.3, 0.35);
    assert.ok(reach > 0.05 && reach <= 0.65);
    assert.equal(readHandshakeReach(0.35, 0.3), reach);
  });
});
