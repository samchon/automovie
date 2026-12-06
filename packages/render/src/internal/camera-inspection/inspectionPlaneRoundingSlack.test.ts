import { Plane, Vector3 } from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { inspectionPlaneRoundingSlack } from "./inspectionPlaneRoundingSlack";

describe("inspectionPlaneRoundingSlack", (): void => {
  test("allows 32 epsilon at the origin of a plane through it", (): void => {
    assert.equal(inspectionPlaneRoundingSlack(new Plane(new Vector3(0, 1, 0), 0), new Vector3()), 32 * Number.EPSILON);
  });

  test("grows with every product and the constant that the signed distance sums", (): void => {
    const plane: Plane = new Plane(new Vector3(0.6, -0.8, 0), -3);
    // |0.6 x 10| + |-0.8 x 5| + |0 x 7| + |-3| = 13, plus one.
    assert.equal(inspectionPlaneRoundingSlack(plane, new Vector3(10, 5, 7)), 32 * Number.EPSILON * 14);
    assert.equal(inspectionPlaneRoundingSlack(plane, new Vector3(-10, -5, -7)), 32 * Number.EPSILON * 14);
  });

  test("bounds the actual roundoff of a far point's distance", (): void => {
    const plane: Plane = new Plane().setFromNormalAndCoplanarPoint(new Vector3(1, 2, 3).normalize(), new Vector3(1e6, -2e6, 3e5));
    const point: Vector3 = new Vector3(1e6 + 0.1, -2e6, 3e5);
    const exact: number = 0.1 * plane.normal.x;
    assert.ok(Math.abs(plane.distanceToPoint(point) - exact) <= inspectionPlaneRoundingSlack(plane, point));
  });
});
