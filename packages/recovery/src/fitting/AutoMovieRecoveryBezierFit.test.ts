import type { IAutoMoviePolylineFitInput } from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieRecoveryBezierFit } from "../index";

describe("AutoMovieRecoveryBezierFit.fit", () => {
  test("fits a straight three-millimetre path in one span", () => {
    const { curve } = AutoMovieRecoveryBezierFit.fit(threeMillimetrePath());
    assert.equal(curve.spans.length, 1);
    assert.ok(Math.abs(curve.phaseIntervals[0]! - 3) <= 1e-6);
  });

  test("refuses invalid options and observations before reporting correspondence", () => {
    const refusals: readonly [Partial<IAutoMoviePolylineFitInput>, RegExp][] = [
      [{ toleranceMm: 0 }, /positive tolerance/],
      [{ maxSpans: 0 }, /span budget of at least one/],
      [{ corners: [2] }, /Corner index does not address an observation/],
      [{ corners: [-1] }, /Corner index does not address an observation/],
      [{ pointsMm: [[0, 0, 0]] }, /ordered physical observations/],
    ];
    for (const [override, diagnostic] of refusals) {
      let observations: number = 0;
      assert.throws(
        () =>
          AutoMovieRecoveryBezierFit.fit(
            { ...threeMillimetrePath(), ...override },
            () => {
              observations++;
            },
          ),
        diagnostic,
      );
      assert.equal(observations, 0);
    }
  });
});

function threeMillimetrePath(): IAutoMoviePolylineFitInput {
  return {
    name: "three-mm-line",
    pointsMm: [
      [0, 0, 0],
      [3, 0, 0],
    ],
    closed: false,
    corners: [],
    toleranceMm: 0.1,
    maxSpans: 1,
    parameterization: "chord",
  };
}
