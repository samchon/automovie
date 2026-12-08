import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { prepareTravelHumanCurve } from "./prepareTravelHumanCurve";

describe("prepareTravelHumanCurve", () => {
  test("matches exact Euclidean chord length on linear segments and returns zero on empty or disjoint windows", () => {
    // Linear 3D path from (0, 0, 0) to (3, 4, 0) over [0, 1] has constant speed 5 m/s.
    const curve: IAutoMovieMotionHumanPreparedCurve = {
      times: [0, 1],
      width: 3,
      degree: 1,
      coefficients: [0, 3, 0, 4, 0, 0],
    };
    const travel = prepareTravelHumanCurve(curve);

    assert.ok(Math.abs(travel(0, 1) - 5) <= 1e-12);
    assert.ok(Math.abs(travel(0.25, 0.75) - 2.5) <= 1e-12);
    assert.equal(travel(0.6, 0.6), 0);
    assert.equal(travel(0.8, 0.2), 0);
    assert.equal(travel(2, 3), 0);
  });
});
