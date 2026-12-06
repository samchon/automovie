import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { radiansHumanCurve } from "./radiansHumanCurve";

test("scales every coefficient from degrees to radians and keeps the layout", () => {
  const degrees: IAutoMovieMotionHumanPreparedCurve = {
    times: [0, 1],
    width: 1,
    degree: 3,
    coefficients: [180, -90, 0, 360],
  };
  const radians = radiansHumanCurve(degrees);
  assert.deepEqual(radians.coefficients, [Math.PI, -Math.PI / 2, 0, 2 * Math.PI]);
  assert.deepEqual(radians.times, [0, 1]);
  assert.equal(radians.width, 1);
  assert.equal(radians.degree, 3);
  // The input curve is left in degrees.
  assert.deepEqual(degrees.coefficients, [180, -90, 0, 360]);
});
