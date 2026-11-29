import { TestValidator } from "@nestia/e2e";

import { FamilyConicFit } from "../../../reference-conics/FamilyConicFit";

/**
 * A fit whose best point lies outside the admissible region must end at the
 * best admissible point, sliding along the region's wall, and not stop where
 * its steps first reach the wall (`FamilyConicFit.descend`, the fit's step
 * search). A damped step that crosses the wall and is only shortened creeps up
 * to the wall along its own direction and stops there, since every shorter step
 * along it crosses the wall again: the face's lips stopped so on the least
 * tangent meeting at the mouth's corner, 4e-7 inside the margin.
 *
 * Fixture: the nearest point to `p = (2, 1)` inside the unit disk, `|x - p|^2`
 * with `1 - |x|^2 >= 0`, from `(0, -0.5)`: residuals `x - p`, the Gauss-Newton
 * system the identity, rounds of `descend` run until one accepts no step. The
 * best admissible point is the radial projection `p / |p|`. Every damped step
 * is `(p - x) / (1 + lambda)`, along the segment from the start to `p`, so a
 * step only shortened stops where that segment meets the circle, at `(0.973,
 * 0.230)`, 0.231 from the projection.
 *
 * Scenarios:
 *
 * 1. The rounds end at the projection within 1e-3.
 * 2. Every point they pass through is admissible.
 *
 * @evidence contracts/development/testing.md#behavioral-verification `FamilyConicFit.descend` runs round by round as the fit runs it, on a closed-form problem whose constraint binds.
 * @evidence contracts/development/testing.md#independent-expectations The constrained minimiser of the distance to a point outside a disk is its radial projection, and the shortened steps' stop is the segment's meeting with the circle, both closed forms.
 * @evidence contracts/development/common.md#meaningful-documentation The comment states the contract, the fixture and each scenario's expectation.
 */
export function test_recovery_fitting_margin_slide(): void {
  const p: [number, number] = [2, 1];
  function inside(x: readonly number[]): number {
    return 1 - x[0]! * x[0]! - x[1]! * x[1]!;
  }
  function cost(x: readonly number[]): number {
    return (x[0]! - p[0]) ** 2 + (x[1]! - p[1]) ** 2;
  }
  let x: number[] = [0, -0.5];
  let lambda: number = 1e-3;
  let admissible: boolean = true;
  for (let round: number = 0; round < 500; ++round) {
    const at: number[] = [...x];
    const found: FamilyConicFit.IDescended | null = FamilyConicFit.descend({
      normal: [
        [1, 0],
        [0, 1],
      ],
      gradient: [at[0]! - p[0], at[1]! - p[1]],
      lambda,
      current: cost(at),
      trial: (delta: readonly number[]): number | null => {
        const next: number[] = [at[0]! + delta[0]!, at[1]! + delta[1]!];
        return inside(next) >= 0 ? cost(next) : null;
      },
      crossed: (delta: readonly number[]): FamilyConicFit.ICrossed[] => {
        const next: number[] = [at[0]! + delta[0]!, at[1]! + delta[1]!];
        return inside(next) >= 0
          ? []
          : [
              {
                key: "disk",
                value: inside(at),
                after: inside(next),
                gradient: [-2 * at[0]!, -2 * at[1]!],
              },
            ];
      },
    });
    if (found === null) break;
    x = [at[0]! + found.delta[0]!, at[1]! + found.delta[1]!];
    lambda = found.lambda;
    if (inside(x) < 0) admissible = false;
  }
  const projection: number[] = [
    p[0] / Math.hypot(...p),
    p[1] / Math.hypot(...p),
  ];

  // 1.
  TestValidator.predicate(
    "ends at the projection",
    Math.hypot(x[0]! - projection[0]!, x[1]! - projection[1]!) <= 1e-3,
  );

  // 2.
  TestValidator.predicate("admissible throughout", admissible);
}
