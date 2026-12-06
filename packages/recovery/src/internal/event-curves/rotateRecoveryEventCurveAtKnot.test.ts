import type {
  IAutoMovieRecoveryEventCurveArc,
  IAutoMovieRecoveryEventCurveCoefficients,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createRecoveryEventCurve } from "./createRecoveryEventCurve";
import { evaluateRecoveryEventCurve } from "./evaluateRecoveryEventCurve";
import { rotateRecoveryEventCurveAtKnot } from "./rotateRecoveryEventCurveAtKnot";

describe("rotateRecoveryEventCurveAtKnot", (): void => {
  /** An L of two straight spans whose phase widths are 1 and 3. */
  const corner: IAutoMovieRecoveryEventCurveCoefficients = {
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

  /** The corner closed by a return span along the x axis. */
  function loop(): IAutoMovieRecoveryEventCurveArc {
    return createRecoveryEventCurve({
      ...corner,
      closed: true,
      canonicalKnots: [0, 0.25, 1],
      spans: [corner.spans[0]!, [[1.5, 0, 0], [1, 0, 0], [0.5, 0, 0], [0, 0, 0]]],
    });
  }

  test("moves a closed arc's phase origin to an existing knot", (): void => {
    const shifted: IAutoMovieRecoveryEventCurveArc = rotateRecoveryEventCurveAtKnot(loop(), 1);
    assert.equal(shifted.closed, true);
    assert.deepEqual(shifted.canonicalKnots, [0, 0.75, 1]);
    assert.deepEqual(shifted.pieces.map(({ source }) => source.authority), ["corner.span1", "corner.span0"]);
    assert.deepEqual(shifted.pieces[0]?.source.endpointAuthorities, ["corner.knot1", "corner.knot0"]);
    assert.deepEqual(evaluateRecoveryEventCurve(shifted, 0), [1.5, 0, 0]);
    assert.deepEqual(evaluateRecoveryEventCurve(shifted, 1), [1.5, 0, 0]);
  });

  test("refuses a missing knot and an open path", (): void => {
    assert.throws(() => rotateRecoveryEventCurveAtKnot(loop(), 2), /existing knot/u);
    assert.throws(() => rotateRecoveryEventCurveAtKnot(createRecoveryEventCurve(corner), 1), /closed path/u);
  });
});
