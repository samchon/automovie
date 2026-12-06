import type {
  AutoMovieCubicBezierControls3,
  IAutoMovieCubicBezierCurve64,
  IAutoMovieRecoveryEventCurvePiece,
} from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readRecoveryEventCurveControls } from "./readRecoveryEventCurveControls";

describe("readRecoveryEventCurveControls", (): void => {
  const curve: IAutoMovieCubicBezierCurve64 = {
    type: "cubicBezier",
    name: "arc",
    closed: false,
    unit: "mm",
    phaseUnit: "mm",
    phaseIntervals: [3],
    spans: [[[0, 0, 0], [1, 0, 0], [2, 0, 0], [3, 0, 0]]],
  };

  function piece(start: number, end: number): IAutoMovieRecoveryEventCurvePiece {
    return { source: { authority: "arc", curve, endpointAuthorities: ["start", "end"], start, end }, width: 1 };
  }

  function xs(controls: AutoMovieCubicBezierControls3): number[] {
    return controls.map((point: readonly number[]): number => point[0]!);
  }

  function close(actual: number[], expected: number[]): boolean {
    return actual.every((value: number, at: number): boolean => nclose(value, expected[at]!, 1e-12));
  }

  test("restricts native cubic controls to forward and reversed occurrences", (): void => {
    assert.equal(close(xs(readRecoveryEventCurveControls(piece(0, 1))), [0, 1, 2, 3]), true, "the whole curve");
    assert.equal(close(xs(readRecoveryEventCurveControls(piece(0.5, 1))), [1.5, 2, 2.5, 3]), true, "the upper half");
    assert.equal(
      close(xs(readRecoveryEventCurveControls(piece(1, 0.5))), [3, 2.5, 2, 1.5]),
      true,
      "the upper half reversed",
    );
  });

  test("pins the end controls to the native curve values on request", (): void => {
    const pinned: AutoMovieCubicBezierControls3 = readRecoveryEventCurveControls(piece(0.25, 0.75), true);
    assert.deepEqual([pinned[0][0], pinned[3][0]], [0.75, 2.25]);
  });

  test("refuses an empty interval, an interval outside the chart and a nonpositive width", (): void => {
    assert.throws(() => readRecoveryEventCurveControls(piece(0.5, 0.5)), /nonempty oriented/u, "an empty interval");
    assert.throws(() => readRecoveryEventCurveControls(piece(0, 1.5)), /normalized native interval/u, "outside");
    assert.throws(
      () => readRecoveryEventCurveControls({ ...piece(0, 1), width: 0 }),
      /positive chart width/u,
      "a zero width",
    );
  });
});
