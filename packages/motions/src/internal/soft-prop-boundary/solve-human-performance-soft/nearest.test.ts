import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { nearest } from "./nearest";

describe("nearest", () => {
  test("finds the free particle nearest the socket, skipping fixed ends", () => {
    // Particles on x at 0..4; with one fixed at each end, 1..3 are free.
    const positions = new Float64Array([0, 0, 0, 1, 0, 0, 2, 0, 0, 3, 0, 0, 4, 0, 0]);
    assert.equal(nearest(positions, { x: 2.2, y: 0, z: 0 }, 1), 2);
    assert.equal(nearest(positions, { x: -5, y: 0, z: 0 }, 1), 1);
    assert.equal(nearest(positions, { x: 9, y: 1, z: 0 }, 1), 3);
  });

  test("keeps the earlier particle on a tie", () => {
    const positions = new Float64Array([0, 0, 0, 1, 0, 0, 2, 0, 0]);
    assert.equal(nearest(positions, { x: 0.5, y: 0, z: 0 }, 0), 0);
  });
});
