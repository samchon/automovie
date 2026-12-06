import { Plane, Vector3 } from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { flipCameraPlane } from "./flipCameraPlane";

describe("flipCameraPlane", (): void => {
  test("negates the normal and the constant without touching the source plane", (): void => {
    const plane: Plane = new Plane(new Vector3(0, 1, 0), 2);
    const flipped: Plane = flipCameraPlane(plane);
    assert.equal(flipped.normal.y, -1);
    assert.equal(Math.abs(flipped.normal.x) + Math.abs(flipped.normal.z), 0);
    assert.equal(flipped.constant, -2);
    assert.deepEqual(plane.normal.toArray(), [0, 1, 0]);
    assert.equal(plane.constant, 2);
  });
});
