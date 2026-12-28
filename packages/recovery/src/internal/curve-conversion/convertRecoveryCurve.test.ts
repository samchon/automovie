import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieCubicBezierCurve64,
} from "@automovie/interface";
import type { IAutoMovieRecoveryHermiteCurve } from "../contracts";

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
