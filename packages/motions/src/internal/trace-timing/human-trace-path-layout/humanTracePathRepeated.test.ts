import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { humanTracePathRepeated } from "./humanTracePathRepeated";

describe("humanTracePathRepeated", () => {
  test("finds the first point equal to the one before it", () => {
    assert.equal(
      humanTracePathRepeated([
        { x: 0, y: 0, z: 0 },
        { x: 1, y: 0, z: 0 },
        { x: 1, y: 0, z: 0 },
        { x: 1, y: 0, z: 0 },
      ]),
      2,
    );
  });

  test("reads -1 for distinct neighbours, even when a point recurs later", () => {
    assert.equal(
      humanTracePathRepeated([
        { x: 0, y: 0, z: 0 },
        { x: 1e-12, y: 0, z: 0 },
        { x: 0, y: 0, z: 0 },
      ]),
      -1,
    );
  });
});
