import type { IAutoMovieRecoveryEventCurveArc } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createRecoveryEventCurve } from "./createRecoveryEventCurve";
import { readRecoveryEventCurveControls } from "./readRecoveryEventCurveControls";
import { reverseRecoveryEventCurve } from "./reverseRecoveryEventCurve";

describe("reverseRecoveryEventCurve", (): void => {
  test("reverses canonical knots and source occurrences without altering the source path", (): void => {
    const original: IAutoMovieRecoveryEventCurveArc = createRecoveryEventCurve({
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
      canonicalKnots: [0, 0.25, 1],
    });
    const reversed: IAutoMovieRecoveryEventCurveArc = reverseRecoveryEventCurve(original);
    assert.deepEqual(reversed.canonicalKnots, [0, 0.75, 1]);
    assert.deepEqual(reversed.pieces.map(({ source }) => [source.authority, source.start, source.end]), [
      ["corner.span1", 1, 0], ["corner.span0", 1, 0],
    ]);
    assert.deepEqual(readRecoveryEventCurveControls(reversed.pieces[0]!), [
      [1.5, 3, 0], [1.5, 2, 0], [1.5, 1, 0], [1.5, 0, 0],
    ]);
    assert.deepEqual(original.canonicalKnots, [0, 0.25, 1]);
    assert.deepEqual(original.pieces.map(({ source }) => [source.start, source.end]), [[0, 1], [0, 1]]);
  });
});
