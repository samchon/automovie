import type {
  IAutoMovieRecoveryEventCurveArc,
  IAutoMovieRecoveryEventCurveCoefficients,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createRecoveryEventCurve } from "./createRecoveryEventCurve";
import { evaluateRecoveryEventCurve } from "./evaluateRecoveryEventCurve";
import { restrictRecoveryEventCurve } from "./restrictRecoveryEventCurve";

describe("restrictRecoveryEventCurve", (): void => {
  test("retains the two original interval occurrences of a restriction across a knot", (): void => {
    const arc: IAutoMovieRecoveryEventCurveArc = createRecoveryEventCurve(corner());
    const restricted: IAutoMovieRecoveryEventCurveArc = restrictRecoveryEventCurve(arc, 0.125, 0.625);
    assert.equal(restricted.closed, false);
    assert.deepEqual(restricted.pieces.map(({ width, source }) => [width, source.authority, source.start, source.end]), [
      [0.125, "corner.span0", 0.5, 1],
      [0.375, "corner.span1", 0, 0.5],
    ]);
    assert.deepEqual(evaluateRecoveryEventCurve(restricted, 0), [0.75, 0, 0]);
    assert.deepEqual(evaluateRecoveryEventCurve(restricted, 1), [1.5, 1.5, 0]);
  });

  test("refuses an empty interval", (): void => {
    assert.throws(
      () => restrictRecoveryEventCurve(createRecoveryEventCurve(corner()), 0.5, 0.5),
      /increasing normalized interval/u,
    );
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
