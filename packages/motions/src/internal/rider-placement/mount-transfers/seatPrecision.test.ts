import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { seatPrecision } from "./seatPrecision";

function bounds(min: [number, number, number], max: [number, number, number]) {
  return {
    min: { x: min[0], y: min[1], z: min[2] },
    max: { x: max[0], y: max[1], z: max[2] },
  };
}

describe("seatPrecision", () => {
  test("scales 64 ulps of one by the largest sagittal and vertical coordinate", () => {
    assert.equal(seatPrecision(bounds([-9, -9, -3], [9, 0.5, 2]), 1.5), 64 * Number.EPSILON * 3);
    assert.equal(seatPrecision(bounds([0, 0, -1], [0, 4, 1]), -2), 64 * Number.EPSILON * 4);
    assert.equal(seatPrecision(bounds([0, 0, 0], [0, 0, 0]), -7), 64 * Number.EPSILON * 7);
  });

  test("ignores the lateral extent and the lower face", () => {
    assert.equal(seatPrecision(bounds([-50, -50, 0], [50, 0, 0]), 0), 64 * Number.EPSILON);
  });

  test("never falls below 64 ulps of one", () => {
    assert.equal(seatPrecision(bounds([0, 0, -0.1], [0, 0.2, 0.3]), 0.4), 64 * Number.EPSILON);
  });
});
