import type { IAutoMovieCubicBezierCurve64 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { normalizeRecoveryOpenPath } from "./normalizeRecoveryOpenPath";

describe("normalizeRecoveryOpenPath", (): void => {
  function rightAnglePath(): IAutoMovieCubicBezierCurve64 {
    return {
      type: "cubicBezier",
      name: "open-right-angle",
      closed: false,
      unit: "mm",
      phaseUnit: "mm",
      phaseIntervals: [1, 3],
      spans: [
        [
          [0, 0, 0],
          [1, 0, 0],
          [2, 0, 0],
          [3, 0, 0],
        ],
        [
          [3, 0, 0],
          [3, 1, 0],
          [3, 2, 0],
          [3, 3, 0],
        ],
      ],
    };
  }

  test("normalizes widths and reverses both spans and controls together", (): void => {
    const curve: IAutoMovieCubicBezierCurve64 = rightAnglePath();
    const forward = normalizeRecoveryOpenPath(curve, false);
    const backward = normalizeRecoveryOpenPath(curve, true);
    const a = curve.spans[0]!;
    const b = curve.spans[1]!;
    assert.equal(forward.phaseUnit, "normalized");
    assert.deepEqual(forward.spans, [a, b]);
    assert.deepEqual(backward.spans, [
      [b[3], b[2], b[1], b[0]],
      [a[3], a[2], a[1], a[0]],
    ]);
    // Widths one and three divide by their sum four and close the unit phase exactly.
    for (const [normalized, first, second] of [
      [forward, 0.25, 0.75],
      [backward, 0.75, 0.25],
    ] as const) {
      const [left, right] = normalized.phaseIntervals;
      assert.ok(Math.abs(left! - first) <= 1e-15);
      assert.ok(Math.abs(right! - second) <= 1e-15);
      assert.equal(left! + right!, 1);
    }
    assert.deepEqual(curve.phaseIntervals, [1, 3]);
  });

  test("closes the unit phase exactly when the widths do not divide evenly", (): void => {
    const curve: IAutoMovieCubicBezierCurve64 = rightAnglePath();
    const thirds = normalizeRecoveryOpenPath(
      { ...curve, phaseIntervals: [1, 1, 1], spans: [curve.spans[0]!, curve.spans[1]!, curve.spans[1]!] },
      false,
    );
    assert.equal(thirds.phaseIntervals.reduce((sum, width) => sum + width, 0), 1);
  });

  test("refuses closed, non-millimetre and mismatched paths and zero total phase", (): void => {
    const curve: IAutoMovieCubicBezierCurve64 = rightAnglePath();
    for (const invalid of [
      { ...curve, closed: true },
      { ...curve, phaseIntervals: [4] },
    ])
      assert.throws(() => normalizeRecoveryOpenPath(invalid, false), /Saved open cubic millimetre authority required/u);
    assert.throws(
      () => normalizeRecoveryOpenPath({ ...curve, phaseIntervals: [0, 0] }, false),
      /Open curve phase cannot be normalized/u,
    );
  });
});
