import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { humanTracePathLength } from "./humanTracePathLength";

describe("humanTracePathLength", () => {
  test("sums the chords of a 3-4-5 corner and a vertical leg", () => {
    // 0.3 m along x, 0.4 m along z (0.5 m chord), then 0.12 m straight up.
    const length: number = humanTracePathLength([
      { x: 0, y: 0, z: 0 },
      { x: 0.3, y: 0, z: 0.4 },
      { x: 0.3, y: 0.12, z: 0.4 },
    ]);
    assert.ok(Math.abs(length - 0.62) < 1e-15);
  });

  test("measures no length for a single point or a repeated point", () => {
    assert.equal(humanTracePathLength([{ x: 1, y: 2, z: 3 }]), 0);
    assert.equal(
      humanTracePathLength([
        { x: 1, y: 2, z: 3 },
        { x: 1, y: 2, z: 3 },
      ]),
      0,
    );
  });
});
