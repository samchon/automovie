import type {
  IAutoMovieRecoveryEventCurveArc,
  IAutoMovieRecoveryEventCurveCoefficients,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { computeRecoveryEventCurveKnots } from "./computeRecoveryEventCurveKnots";
import { createRecoveryEventCurve } from "./createRecoveryEventCurve";

describe("computeRecoveryEventCurveKnots", (): void => {
  test("normalizes authored knot widths without an explicit partition", (): void => {
    assert.deepEqual(computeRecoveryEventCurveKnots(createRecoveryEventCurve(corner())), [0, 0.25, 1]);
  });

  test("returns a copy of explicit canonical knots", (): void => {
    const specified: IAutoMovieRecoveryEventCurveArc = createRecoveryEventCurve({ ...corner(), canonicalKnots: [0, 0.75, 1] });
    const knots: number[] = computeRecoveryEventCurveKnots(specified);
    assert.deepEqual(knots, [0, 0.75, 1]);
    knots[1] = 0.25;
    assert.deepEqual(specified.canonicalKnots, [0, 0.75, 1]);
  });

  /** An L of two straight spans whose phase widths are 1 and 3. */
  function corner(): IAutoMovieRecoveryEventCurveCoefficients {
    return {
      type: "cubicBezier",
      name: "corner",
      closed: false,
      unit: "mm",
      phaseUnit: "mm",
      phaseIntervals: [1, 3],
      spans: [
        [[0, 0, 0], [0.5, 0, 0], [1, 0, 0], [1.5, 0, 0]],
        [[1.5, 0, 0], [1.5, 1, 0], [1.5, 2, 0], [1.5, 3, 0]],
      ],
    };
  }
});
