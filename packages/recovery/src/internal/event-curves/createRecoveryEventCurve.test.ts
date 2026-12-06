import type {
  IAutoMovieRecoveryEventCurveArc,
  IAutoMovieRecoveryEventCurveCoefficients,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createRecoveryEventCurve } from "./createRecoveryEventCurve";

describe("createRecoveryEventCurve", (): void => {
  test("names each span and knot occurrence of the source path", (): void => {
    const arc: IAutoMovieRecoveryEventCurveArc = createRecoveryEventCurve(corner());
    assert.equal(arc.id, "corner");
    assert.equal(arc.closed, false);
    assert.deepEqual(
      arc.pieces.map(({ width, source }) => [width, source.authority, source.endpointAuthorities, source.start, source.end]),
      [
        [1, "corner.span0", ["corner.knot0", "corner.knot1"], 0, 1],
        [3, "corner.span1", ["corner.knot1", "corner.knot2"], 0, 1],
      ],
    );
  });

  test("copies explicit canonical knots away from the caller", (): void => {
    const canonicalKnots: number[] = [0, 0.5, 1];
    const specified: IAutoMovieRecoveryEventCurveArc = createRecoveryEventCurve({ ...corner(), canonicalKnots });
    canonicalKnots[1] = 0.75;
    assert.deepEqual(specified.canonicalKnots, [0, 0.5, 1]);
  });

  test("refuses repeated canonical knots and a nonpositive phase width", (): void => {
    for (const canonicalKnots of [[0, 0, 1], [0, 1, 1]])
      assert.throws(
        () => createRecoveryEventCurve({ ...corner(), canonicalKnots }),
        /strictly increasing/u,
        JSON.stringify(canonicalKnots),
      );
    assert.throws(() => createRecoveryEventCurve({ ...corner(), phaseIntervals: [1, 0] }), /positive phase width/u);
  });

  test("refuses a stored periodic curve whose seam does not close", (): void => {
    assert.throws(() => createRecoveryEventCurve({ ...corner(), closed: true }), /conflicting seam endpoints/u);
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
