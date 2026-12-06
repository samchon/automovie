import type {
  AutoMovieCubicBezierControls3,
  IAutoMovieCubicBezierCurve64,
  IAutoMovieRecoveryEventCurveSource,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readRecoveryFullParentControls } from "./readRecoveryFullParentControls";

describe("readRecoveryFullParentControls", (): void => {
  const net: AutoMovieCubicBezierControls3 = [
    [0, 0, 0],
    [1, 0, 0],
    [2, 0, 0],
    [3, 0, 0],
  ];
  const curve: IAutoMovieCubicBezierCurve64 = {
    type: "cubicBezier",
    name: "arc",
    closed: false,
    unit: "mm",
    phaseUnit: "mm",
    phaseIntervals: [3],
    spans: [net],
  };

  function source(value: IAutoMovieCubicBezierCurve64): IAutoMovieRecoveryEventCurveSource {
    return { authority: "arc", curve: value, endpointAuthorities: ["start", "end"], start: 0, end: 1 };
  }

  test("returns the single native span", (): void => {
    assert.deepStrictEqual(readRecoveryFullParentControls(source(curve)), net);
  });

  test("rejects a chart of two spans or a zero phase width", (): void => {
    assert.throws(
      () => readRecoveryFullParentControls(source({ ...curve, phaseIntervals: [1, 2], spans: [net, net] })),
      /one millimetre cubic/u,
      "two spans",
    );
    assert.throws(
      () => readRecoveryFullParentControls(source({ ...curve, phaseIntervals: [0] })),
      /original positive phase width/u,
      "a zero phase width",
    );
  });
});
