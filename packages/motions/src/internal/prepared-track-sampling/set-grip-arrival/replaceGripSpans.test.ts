import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { replaceGripSpans } from "./replaceGripSpans";

describe("replaceGripSpans", () => {
  test("splices a key's two incident spans and raises the rest to the higher degree", () => {
    const curve: IAutoMovieMotionHumanPreparedCurve = {
      times: [0, 1, 2, 3, 4],
      width: 1,
      degree: 1,
      coefficients: [0, 1, 10, 2, 20, 3, 30, 4],
    };
    const spans: IAutoMovieMotionHumanPreparedCurve = {
      times: [1, 1.5, 3],
      width: 1,
      degree: 3,
      coefficients: [100, 101, 102, 103, 200, 201, 202, 203],
    };
    assert.deepEqual(replaceGripSpans(curve, 2, spans), {
      times: [0, 1, 1.5, 3, 4],
      width: 1,
      degree: 3,
      coefficients: [
        0, 1, 0, 0,
        100, 101, 102, 103,
        200, 201, 202, 203,
        30, 4, 0, 0,
      ],
    });
  });

  test("pads lower-degree spans lane by lane and keeps the curve's own fields", () => {
    // Three lanes per span; lane l of span s holds `100 s + 10 l + power`.
    const lanes = (spanCount: number, degree: number, base: number): number[] =>
      Array.from({ length: spanCount * 3 }, (_, lane: number): number[] =>
        Array.from(
          { length: degree + 1 },
          (_, power: number): number =>
            base + 100 * Math.floor(lane / 3) + 10 * (lane % 3) + power,
        ),
      ).flat();
    const curve: IAutoMovieMotionHumanPreparedCurve = {
      times: [0, 1, 2, 3],
      width: 3,
      degree: 3,
      coefficients: lanes(3, 3, 0),
      minimumJerk: true,
    };
    const spans: IAutoMovieMotionHumanPreparedCurve = {
      times: [0, 0.5, 2],
      width: 3,
      degree: 1,
      coefficients: lanes(2, 1, 1000),
    };
    const result: IAutoMovieMotionHumanPreparedCurve = replaceGripSpans(
      curve,
      1,
      spans,
    );
    const padded: number[] = lanes(2, 1, 1000).flatMap(
      (value: number, i: number): number[] => (i % 2 === 1 ? [value, 0, 0] : [value]),
    );
    assert.deepEqual(result, {
      times: [0, 0.5, 2, 3],
      width: 3,
      degree: 3,
      coefficients: [...padded, ...curve.coefficients.slice(2 * 3 * 4)],
      minimumJerk: true,
    });
  });
});
