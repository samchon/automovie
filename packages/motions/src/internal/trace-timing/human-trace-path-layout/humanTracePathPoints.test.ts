import type { IAutoMovieMotionHumanTracePolyline } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { humanTracePathPoints } from "./humanTracePathPoints";

describe("humanTracePathPoints", () => {
  test("copies a polyline's points", () => {
    const path: IAutoMovieMotionHumanTracePolyline = {
      type: "polyline",
      points: [{ x: 0, y: 0, z: 0 }, { x: 0.1, y: 0.02, z: 0 }],
    };
    const points = humanTracePathPoints(path, 0, 0);
    assert.deepEqual(points, path.points);
    assert.notEqual(points[0], path.points[0]);
  });

  test("lays a circle on its rim from the start angle, closing where it began", () => {
    const radius: number = 0.05;
    const start: number = Math.PI / 3;
    const points = humanTracePathPoints({ type: "circle", radius }, radius, start);
    const first = points[0]!;
    const last = points[points.length - 1]!;
    assert.ok(Math.abs(first.x - radius * Math.cos(start)) < 1e-15);
    assert.ok(Math.abs(first.z - radius * Math.sin(start)) < 1e-15);
    assert.ok(Math.hypot(first.x - last.x, first.z - last.z) < 1e-15);
    for (const p of points) {
      assert.equal(p.y, 0);
      assert.ok(Math.abs(Math.hypot(p.x, p.z) - radius) < 1e-15);
    }
  });

  test("goes round a circle once per turn, with one more point to close", () => {
    const once = humanTracePathPoints({ type: "circle", radius: 0.05 }, 0.05, 0);
    const thrice = humanTracePathPoints(
      { type: "circle", radius: 0.05, turns: 3 },
      0.05,
      0,
    );
    assert.equal(thrice.length - 1, 3 * (once.length - 1));
  });
});
