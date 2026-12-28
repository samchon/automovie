import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieCubicBezierCurve64,
} from "@automovie/interface";
import type { IAutoMovieRecoveryHermiteCurve } from "../contracts";

import { AutoMovieRecoveryCurveConversion } from "../../index";
import { convertRecoveryCurve } from "./convertRecoveryCurve";

describe("convertRecoveryCurve", (): void => {
  /** One polynomial span, two millimetres of phase wide. */
  const bezier: IAutoMovieCubicBezierCurve64 = {
    type: "cubicBezier",
    name: "polynomial",
    closed: false,
    unit: "mm",
    phaseUnit: "mm",
    phaseIntervals: [2],
    spans: [
      [
        [0, 0, 0],
        [0, 0, 4 / 3],
        [4 / 3, 0, 8 / 3],
        [4, 8, 4],
      ],
    ],
  };

  test("keeps independent turn widths and rotated endpoint jets across a bundle", (): void => {
    const ramp: IAutoMovieCubicBezierCurve64 = {
      ...bezier,
      phaseUnit: "turn",
      phaseIntervals: [0.25],
      spans: [[[8, -2, 3], [8, -2, 2], [8, -2, 1], [8, -2, 0]]],
    };
    for (const [curve, expected] of [
      [bezier, [4, 12, 2]],
      [ramp, [0, 0, -12]],
    ] as const) {
      const result = AutoMovieRecoveryCurveConversion.convertCurve(curve, "hermite");
      close(result.spans[0]!.endDerivative, expected);
      const bundle = AutoMovieRecoveryCurveConversion.convertBundle(
        { reports: [{ open: [], partial: [{ curve }] }] },
        "hermite",
      );
      assert.deepEqual(bundle.reports[0]!.partial[0]!.curve, result);
      const kept = AutoMovieRecoveryCurveConversion.convertCurve(curve, "bezier");
      assert.deepEqual(kept, curve);
      assert.notEqual(kept.phaseIntervals, curve.phaseIntervals);
      assert.notEqual(kept.spans[0]![1], curve.spans[0]![1]);
    }
  });

  test("refuses stalled or overflowing cumulative phase in both bases", (): void => {
    for (const phaseIntervals of [
      [1, Number.MIN_VALUE],
      [Number.MAX_VALUE, Number.MAX_VALUE],
      [1, Infinity],
    ]) {
      const curve = { ...bezier, spans: [bezier.spans[0]!, bezier.spans[0]!], phaseIntervals };
      for (const format of ["bezier", "hermite"] as const) {
        assert.throws(
          () => AutoMovieRecoveryCurveConversion.convertCurve(curve, format),
          /phase/u,
        );
        assert.throws(
          () => AutoMovieRecoveryCurveConversion.convertBundle(
            { sections: [{ loops: [{ curve }] }] }, format,
          ),
          /phase/u,
        );
      }
    }
  });

  test("refuses overflowing handles in a saved Hermite arc", (): void => {
    const curve: IAutoMovieRecoveryHermiteCurve = {
      ...bezier, type: "cubicHermite", phaseIntervals: [6],
      spans: [{
        start: [0, 0, 0], end: [0, 2, 0],
        startDerivative: [0, 1, 0], endDerivative: [0, 0, Number.MAX_VALUE],
      }],
    };
    assert.throws(
      () => AutoMovieRecoveryCurveConversion.convertCurve(curve, "bezier"),
      /handle/u,
    );
    assert.throws(
      () => AutoMovieRecoveryCurveConversion.convertBundle(
        { reports: [{ open: [{ curve }] }] }, "bezier",
      ),
      /handle/u,
    );
  });

  function close(actual: readonly number[], expected: readonly number[]): void {
    assert.equal(actual.length, expected.length);
    for (const [index, value] of expected.entries())
      assert.ok(Math.abs(actual[index]! - value) <= 1e-12, `${actual[index]} vs ${value} at ${index}`);
  }

  test("round-trips cubic controls and derivatives over the original phase width", (): void => {
    const hermite: IAutoMovieRecoveryHermiteCurve = convertRecoveryCurve(bezier, "hermite");
    assert.equal(hermite.type, "cubicHermite");
    assert.equal(hermite.name, "polynomial");
    const span = hermite.spans[0]!;
    close(span.start, [0, 0, 0]);
    close(span.end, [4, 8, 4]);
    // Derivatives are per phase millimetre: 3 (P1 - P0) / 2 and 3 (P3 - P2) / 2.
    close(span.startDerivative, [0, 0, 2]);
    close(span.endDerivative, [4, 12, 2]);
    const back: IAutoMovieCubicBezierCurve64 = convertRecoveryCurve(hermite, "bezier");
    assert.equal(back.type, "cubicBezier");
    back.spans[0]!.forEach((control, k: number): void => close(control, bezier.spans[0]![k]!));
  });

  test("copies Hermite spans it keeps in their basis", (): void => {
    const hermite: IAutoMovieRecoveryHermiteCurve = convertRecoveryCurve(bezier, "hermite");
    const kept: IAutoMovieRecoveryHermiteCurve = convertRecoveryCurve(hermite, "hermite");
    assert.deepEqual(kept, hermite);
    assert.notEqual(kept.spans[0]!.start, hermite.spans[0]!.start);
  });

  test("refuses missing, mismatched or nonpositive phase widths", (): void => {
    for (const curve of [
      { ...bezier, phaseIntervals: [0] },
      { ...bezier, phaseIntervals: [-1] },
      { ...bezier, phaseIntervals: [] },
      { ...bezier, phaseIntervals: [2, 2] },
      { ...bezier, spans: [], phaseIntervals: [] },
    ])
      assert.throws(
        () => convertRecoveryCurve(curve, "hermite"),
        /original positive phase widths are required/u,
      );
  });
});
