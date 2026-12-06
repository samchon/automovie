import type {
  IAutoMovieRecoveryEventCurveArc,
  IAutoMovieRecoveryEventCurveCoefficients,
  IAutoMovieRecoveryEventCurvePiece,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createRecoveryEventCurve } from "./createRecoveryEventCurve";
import { readRecoveryEventCurveControls } from "./readRecoveryEventCurveControls";
import { restrictRecoveryEventCurvePiece } from "./restrictRecoveryEventCurvePiece";

describe("restrictRecoveryEventCurvePiece", (): void => {
  test("restricts one native span to the requested occurrence", (): void => {
    const arc: IAutoMovieRecoveryEventCurveArc = createRecoveryEventCurve(corner());
    const contained: IAutoMovieRecoveryEventCurvePiece = restrictRecoveryEventCurvePiece(arc, 0.25, 0.625);
    assert.deepEqual(readRecoveryEventCurveControls(contained, true), [
      [1.5, 0, 0], [1.5, 0.5, 0], [1.5, 1, 0], [1.5, 1.5, 0],
    ]);
  });

  test("refuses an interval that crosses a native knot", (): void => {
    assert.throws(
      () => restrictRecoveryEventCurvePiece(createRecoveryEventCurve(corner()), 0.125, 0.625),
      /crosses an undeclared native knot/u,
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
