import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { interpolateHumanSoftCoordinate } from "./interpolateHumanSoftCoordinate";

describe("interpolateHumanSoftCoordinate", () => {
  test("interpolates between recorded coordinates", () => {
    assert.equal(interpolateHumanSoftCoordinate(6, -2, 0.25), 4);
    assert.equal(interpolateHumanSoftCoordinate(6, -2, 1), -2);
  });

  test("preserves the exact knot, signed zero included", () => {
    assert.ok(Object.is(interpolateHumanSoftCoordinate(-0, 8, 0), -0));
    assert.equal(interpolateHumanSoftCoordinate(0.1, 0.7, 0), 0.1);
  });
});
