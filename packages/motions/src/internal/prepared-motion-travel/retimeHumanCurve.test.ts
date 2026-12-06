import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareHumanCurve } from "../prepared-tracks/prepareHumanCurve";
import { retimeHumanCurve } from "./retimeHumanCurve";

test(
  "preserves the curve?s sampled values under an affine time change",
  () => {
    function read(curve: IAutoMovieMotionHumanPreparedCurve, t: number): number {
      let segment: number = 0;
      while (t > curve.times[segment + 1]!) ++segment;
      const u: number = t - curve.times[segment]!;
      const stride: number = curve.degree + 1;
      let value: number = 0;
      for (let p: number = curve.degree; p >= 0; --p)
        value = value * u + curve.coefficients[segment * stride + p]!;
      return value;
    }

    const curve: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
      type: "scalar",
      keys: [
        { type: "stop", time: 0, value: 0 },
        { type: "pass", time: 0.5, value: 0.8 },
        { type: "stop", time: 1, value: 1 },
      ],
    });
    const slow: IAutoMovieMotionHumanPreparedCurve = retimeHumanCurve(
      curve,
      1,
      2,
    );
    assert.deepEqual(slow.times, [1, 2, 3], "times");
    assert.ok(
      [0.1, 0.3, 0.7, 0.9].every((t: number): boolean =>
        nclose(read(slow, 1 + 2 * t), read(curve, t), 1e-12),
      ),
      "reads",
    );
  },
);
