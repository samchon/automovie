import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import {
  prepareHumanArmTrajectorySiteEqualities,
} from "../../../../../packages/motions/src/internal/arm-trajectory/solver/prepareHumanArmTrajectorySiteEqualities";
import {
  prepareHumanArmTrajectorySiteRegion,
} from "../../../../../packages/motions/src/internal/arm-trajectory/solver/prepareHumanArmTrajectorySiteRegion";

/**
 * A site selects a feasible contact point before the solver can trade clearance
 * against its location. The exact constraints keep the Jacobian and give each
 * component the same lower and upper step.
 *
 * Scenarios:
 *
 * 1. Offsets (3, -4) mm have length 5 mm, so a disc of radius 2.5 mm moves both
 *    halfway towards zero.
 * 2. The same contact in a radius-6 disc stays pinned where it stands.
 * 3. A zero-radius site keeps all three Cartesian components at its centre.
 * 4. A radius-`2 sqrt(2)` disc holds a square whose corners have coordinates `±2`
 *    mm. Moving the hard contact inside that square can clear a collider.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes radius-constrained contact point selection and its exact three linearized equality rows.
 * @evidence contracts/development/testing.md#behavioral-verification Projects a typed site outside and inside a disc, tries zero radius and solves a rectangular free-contact region.
 * @evidence contracts/development/testing.md#independent-expectations A 3/−4 mm offset has norm 5 mm, so a 2.5 mm disc halves it. A square with ±2 mm coordinates fits the supplied radius 2√2 mm.
 */
export function test_motions_posture_arm_site_equalities(): void {
  const error: Parameters<ReturnType<typeof prepareHumanArmTrajectorySiteEqualities>>[0] = {
    offsets: [3, -4],
    index: [2, 7],
    offsetRows: [
      [2, 1],
      [-1, 3],
    ],
  };
  const outside: IAutoMovieMotionHumanQuadraticProgram.IRow[] =
    prepareHumanArmTrajectorySiteEqualities(2.5, "site")(error);
  TestValidator.equals("the hard coordinates of the projected point", outside, [
    { key: "site|0", index: [2, 7], coef: [2, 1], l: -1.5, u: -1.5 },
    { key: "site|1", index: [2, 7], coef: [-1, 3], l: 2, u: 2 },
  ]);
  TestValidator.equals(
    "a contact in the disc remains fixed",
    prepareHumanArmTrajectorySiteEqualities(
      6,
      "site",
    )(error).map(
      (row: IAutoMovieMotionHumanQuadraticProgram.IRow): number[] => [
        row.l,
        row.u,
      ],
    ),
    [
      [0, 0],
      [0, 0],
    ],
  );
  TestValidator.equals(
    "a point site fixes three components",
    prepareHumanArmTrajectorySiteEqualities(
      0,
      "site",
    )({
      ...error,
      offsets: [3, -4, 2],
      offsetRows: [...error.offsetRows, [0, 2]],
    }).map((row: IAutoMovieMotionHumanQuadraticProgram.IRow): number[] => [
      row.l,
      row.u,
    ]),
    [
      [-3, -3],
      [4, 4],
      [-2, -2],
    ],
  );
  TestValidator.equals(
    "a freely selected contact stays inside the authored region",
    prepareHumanArmTrajectorySiteRegion(2 * Math.SQRT2, "site", 8)(error),
    [
      { key: "site|0", index: [2, 7, 8], coef: [2, 1, -2], l: -1, u: -1 },
      { key: "site|0|box", index: [8], coef: [1], l: -2, u: 0 },
      { key: "site|1", index: [2, 7, 9], coef: [-1, 3, -2], l: 2, u: 2 },
      { key: "site|1|box", index: [9], coef: [1], l: 0, u: 2 },
    ],
  );
}
