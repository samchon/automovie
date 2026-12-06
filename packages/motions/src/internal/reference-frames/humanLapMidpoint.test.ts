import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanLapMidpoint } from "./humanLapMidpoint";

describe("humanLapMidpoint", () => {
  test("is the mean of its two points, whichever comes first", () => {
    assert.deepEqual(humanLapMidpoint({ x: 0, y: 1, z: -2 }, { x: 0.5, y: 0.5, z: 2 }), { x: 0.25, y: 0.75, z: 0 });
    assert.deepEqual(humanLapMidpoint({ x: 0.5, y: 0.5, z: 2 }, { x: 0, y: 1, z: -2 }), { x: 0.25, y: 0.75, z: 0 });
  });
});
