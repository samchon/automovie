import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IPrepareHumanKnotTrajectoryTrajectory } from "./IPrepareHumanKnotTrajectoryTrajectory";
import { prepareHumanSeededKnotsGauss } from "./prepareHumanSeededKnotsGauss";
import type { IHumanQuinticSegmentState } from "./quintic/IHumanQuinticSegmentState";

/** A trajectory whose coordinates are the given polynomials of time. */
function trajectory(
  coordinates: readonly ((t: number) => number)[],
): IPrepareHumanKnotTrajectoryTrajectory {
  return {
    start: 0,
    end: 10,
    position: (t: number): number[] =>
      coordinates.map((f: (t: number) => number): number => f(t)),
    state: (): IHumanQuinticSegmentState => {
      throw new Error("the quadrature reads positions only");
    },
  };
}

function near(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  actual.forEach((value: number, i: number): void =>
    assert.ok(Math.abs(value - expected[i]!) <= 1e-12, `${actual} against ${expected}`),
  );
}

test("integrates each coordinate over the interval, exactly to the fifth degree", () => {
  // Three-point Gauss–Legendre is exact for degree 2n - 1 = 5.
  const quintic: (t: number) => number = (t: number): number => t ** 5 - 2 * t ** 3 + t;
  near(
    prepareHumanSeededKnotsGauss(
      trajectory([(): number => 1, (t: number): number => t * t, quintic]),
      0,
      2,
    ),
    // ∫₀² 1 = 2, ∫₀² t² = 8/3, ∫₀² (t⁵ - 2t³ + t) = 64/6 - 8 + 2.
    [2, 8 / 3, 64 / 6 - 8 + 2],
  );
});

test("integrates over a shifted interval and to zero over a point", () => {
  near(
    prepareHumanSeededKnotsGauss(trajectory([(t: number): number => 3 * t]), 1, 4),
    [22.5],
  );
  near(prepareHumanSeededKnotsGauss(trajectory([(t: number): number => t]), 2, 2), [0]);
});
