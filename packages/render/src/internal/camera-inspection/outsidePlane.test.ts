import { Box3, Plane, Vector3 } from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { outsidePlane } from "./outsidePlane";

describe("outsidePlane", (): void => {
  const box: Box3 = new Box3(new Vector3(-1, -1, -1), new Vector3(1, 1, 1));

  test("is outside when even the nearest corner lies behind the plane", (): void => {
    assert.equal(outsidePlane(box, new Plane(new Vector3(0, 1, 0), -2)), true);
  });

  test("is not outside when the box crosses or touches the plane", (): void => {
    assert.equal(outsidePlane(box, new Plane(new Vector3(0, 1, 0), 0)), false);
    assert.equal(outsidePlane(box, new Plane(new Vector3(0, 1, 0), -1)), false);
  });

  test("is not outside when the box lies wholly in front", (): void => {
    assert.equal(outsidePlane(box, new Plane(new Vector3(0, 1, 0), 5)), false);
  });
});
