import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { humanTraceKeyed } from "./humanTraceKeyed";

const START: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const END: IAutoMovieVector3 = { x: 0.1, y: 0, z: 0 };

describe("humanTraceKeyed", () => {
  test("stretches a rest-to-rest stroke by its minimum-jerk speed peak", () => {
    // A stop-to-stop quintic over L = 0.1 m in T = 1 s peaks at 1.875 L/T =
    // 0.1875 m/s and 10/√3 L/T² ≈ 0.577 m/s² (Flash and Hogan 1985).
    const keyed = humanTraceKeyed([START, END], [0, 1], { velocity: 0.15, acceleration: 16.1 }, 0.001);
    assert.ok(Math.abs(keyed.stretch - 0.1875 / 0.15) < 1e-9, `${keyed.stretch}`);
    assert.ok(Math.abs(keyed.room - 0.15 / 0.1875) < 1e-9, `${keyed.room}`);
  });

  test("leaves a stroke within its limits unstretched, with room to grow", () => {
    const keyed = humanTraceKeyed([START, END], [0, 1], { velocity: 1.5, acceleration: 16.1 }, 0.001);
    assert.equal(keyed.stretch, 1);
    // The acceleration bound gives 16.1 / (10/√3 · 0.1) ≈ 27.9 and the speed
    // bound 1.5 / 0.1875 = 8, the smaller.
    assert.ok(Math.abs(keyed.room - 8) < 1e-9, `${keyed.room}`);
  });

  test("stops at each section end and passes through inner surface points", () => {
    const points: IAutoMovieVector3[] = [
      START,
      { x: 0.05, y: 0, z: 0 },
      { x: 0.1, y: 0, z: 0 },
      { x: 0.15, y: 0.01, z: 0 },
      { x: 0.2, y: 0, z: 0 },
    ];
    const times: number[] = [0, 0.5, 1, 1.5, 2];
    const keyed = humanTraceKeyed(points, times, { velocity: 1.5, acceleration: 16.1 }, 0.001);
    assert.deepEqual(keyed.stops, [0, 1, 2]);
    assert.deepEqual(keyed.surfaces, [{ start: 0, end: 1 }]);
    for (const [i, time] of times.entries()) {
      const at: IAutoMovieVector3 = keyed.at(time);
      const point: IAutoMovieVector3 = points[i]!;
      assert.ok(
        Math.abs(at.x - point.x) + Math.abs(at.y - point.y) + Math.abs(at.z - point.z) < 1e-12,
        `${time}`,
      );
    }
  });
});
