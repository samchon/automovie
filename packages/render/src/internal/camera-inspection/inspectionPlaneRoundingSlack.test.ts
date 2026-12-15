import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { Plane, Vector3 } from "three";

import { inspectionPlaneRoundingSlack } from "./inspectionPlaneRoundingSlack";

describe("inspectionPlaneRoundingSlack", (): void => {
  test("bounds the actual roundoff of a far point's distance", (): void => {
    const plane: Plane = new Plane().setFromNormalAndCoplanarPoint(new Vector3(1, 2, 3).normalize(), new Vector3(1e6, -2e6, 3e5));
    const point: Vector3 = new Vector3(1e6 + 0.1, -2e6, 3e5);
    const exact: number = 0.1 * plane.normal.x;
    assert.ok(Math.abs(plane.distanceToPoint(point) - exact) <= inspectionPlaneRoundingSlack(plane, point));
  });
});
