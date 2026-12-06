import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { humanTracePlace } from "./humanTracePlace";

describe("humanTracePlace", () => {
  test("turns a local point by the frame and moves it to the frame's origin", () => {
    // A quarter turn about +Y takes local +X to world −Z.
    const s: number = Math.SQRT1_2;
    const point = humanTracePlace(
      { position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: s, z: 0, w: s } },
      { x: 0.5, y: 0.1, z: 0 },
    );
    assert.ok(Math.abs(point.x - 1) < 1e-15);
    assert.ok(Math.abs(point.y - 2.1) < 1e-15);
    assert.ok(Math.abs(point.z - 2.5) < 1e-15);
  });
});
