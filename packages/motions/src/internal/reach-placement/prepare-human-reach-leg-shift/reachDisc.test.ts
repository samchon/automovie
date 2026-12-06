import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { reachDisc } from "./reachDisc";

describe("reachDisc", () => {
  test("slices the reach sphere at the hip's height into a disc about the ankle", () => {
    // The ankle lies 0.8 m below the hip, so a 1 m reach leaves a 0.6 m disc.
    const disc = reachDisc({ x: 0, y: 1, z: 0 }, { x: 0.3, y: 0.2, z: 0.4 }, 1);
    assert.ok(disc !== undefined);
    assert.deepEqual(disc.center, { x: 0.3, y: 0, z: 0.4 });
    assert.ok(Math.abs(disc.radius - 0.6) < 1e-15);
  });

  test("leaves a point disc when the reach just meets the hip's plane", () => {
    const disc = reachDisc({ x: 0, y: 1, z: 0 }, { x: 0, y: 0.5, z: 0 }, 0.5);
    assert.equal(disc?.radius, 0);
  });

  test("has no disc when the ankle lies farther below than the reach", () => {
    assert.equal(reachDisc({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 0 }, 0.9), undefined);
  });
});
