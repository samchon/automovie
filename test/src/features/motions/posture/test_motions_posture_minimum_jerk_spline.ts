import { TestValidator } from "@nestia/e2e";

import type { IHumanMinimumJerkSplineDerivatives } from "../../../../../packages/motions/src/internal/posture-curves/IHumanMinimumJerkSplineDerivatives";
import { humanMinimumJerkSplineDerivatives } from "../../../../../packages/motions/src/internal/posture-curves/humanMinimumJerkSplineDerivatives";
import { prepareHumanMinimumJerkSplineQuintic } from "../../../../../packages/motions/src/internal/posture-curves/prepareHumanMinimumJerkSplineQuintic";
import { nclose } from "../../internal/nclose";

/**
 * `HumanMinimumJerkSpline` places via points on the minimum-jerk path through
 * them, at rest at both ends (Flash and Hogan 1985).
 *
 * A via point that lies on the rest-to-rest path of the whole movement adds no
 * constraint, so the spline is that one quintic: from 0 to 2 over 2 s, the
 * middle point at 1 s has the quintic's velocity `15/8 · Δ / T` = 1.875 and, by
 * the path's odd symmetry about its middle, no acceleration.
 *
 * Scenarios:
 *
 * 1. Two points: both ends at rest.
 * 2. Three points on the whole movement's path: the middle's velocity 1.875 and
 *    acceleration 0, the ends at rest.
 * 3. `quintic` at the middle of a rest-to-rest interval from 0 to 1 is ½.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines rest endpoints, treatment of a redundant via point and the normalized rest-to-rest midpoint.
 * @evidence contracts/development/testing.md#behavioral-verification Solves two- and three-point trajectories and queries the scalar quintic halfway.
 * @evidence contracts/development/testing.md#independent-expectations A 2 m path over 2 s has midpoint speed 1.875 and, by odd symmetry about the center, zero acceleration. The normalized midpoint is 1/2.
 */
export function test_motions_posture_minimum_jerk_spline(): void {
  // 1. No interior point.
  const two: IHumanMinimumJerkSplineDerivatives[] =
    humanMinimumJerkSplineDerivatives([0, 1], [[0], [1]]);
  TestValidator.predicate(
    "two points are at rest",
    two.every(
      ({ velocity, acceleration }) =>
        velocity[0] === 0 && acceleration[0] === 0,
    ),
  );

  // 2. A point on the whole movement's path.
  const three: IHumanMinimumJerkSplineDerivatives[] =
    humanMinimumJerkSplineDerivatives([0, 1, 2], [[0], [1], [2]]);
  TestValidator.predicate(
    "the middle point moves at the whole quintic's peak",
    nclose(three[1]!.velocity[0]!, 1.875, ROUNDING) &&
      nclose(three[1]!.acceleration[0]!, 0, ROUNDING) &&
      three[0]!.velocity[0] === 0 &&
      three[2]!.velocity[0] === 0,
  );

  // 3. The interval's Hermite quintic.
  TestValidator.predicate(
    "the rest-to-rest middle is half way",
    nclose(
      prepareHumanMinimumJerkSplineQuintic(
        [0],
        [1],
        [0],
        [0],
        [0],
        [0],
        2,
      )(0.5)[0]!,
      0.5,
      ROUNDING,
    ),
  );
}

/** Rounding of the block-tridiagonal elimination, coordinate units. */
const ROUNDING: number = 1e-9;
