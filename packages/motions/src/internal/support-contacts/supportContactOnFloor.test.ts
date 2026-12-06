import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { supportContactOnFloor } from "./supportContactOnFloor";

describe("supportContactOnFloor", (): void => {
  test("puts an unnamed floor place on the floor", (): void => {
    assert.equal(supportContactOnFloor(null), true);
  });

  test("puts a point at or below floor level on the floor", (): void => {
    assert.equal(supportContactOnFloor({ x: 2, y: 0, z: 1 }), true);
    assert.equal(supportContactOnFloor({ x: 2, y: -0.01, z: 1 }), true);
  });

  test("lifts a point a step's height above the floor off it", (): void => {
    // A stair riser is about 0.17 m (provisional), far beyond a sole's bearing.
    assert.equal(supportContactOnFloor({ x: 0, y: 0.17, z: 0 }), false);
  });
});
