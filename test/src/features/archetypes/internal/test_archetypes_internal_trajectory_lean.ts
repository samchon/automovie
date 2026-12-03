import { AutoMovieArchetypeTrajectory as trajectory } from "@automovie/archetypes";
import { AutoMovieEngineGravity } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { qclose } from "../../internal/qclose";

/**
 * At most eight rounded operations include the half-angle and radian
 * conversion.
 */
const ANGLE_ROUNDING: number = 16 * Number.EPSILON;

/**
 * The single-track lean balances the turn against gravity in the travel frame.
 *
 * Scenarios:
 *
 * 1. At two metres per second and curvature g/4, the lateral acceleration equals
 *    gravity. The forward lean is 45 degrees, the reverse lean is −45, and a
 *    straight path has no lean.
 * 2. A 90-degree bank under a 90-degree yaw multiplies the two half-angle
 *    quaternions in vehicle order while keeping the original location.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines signed turn balance and vehicle-local banking under an authored yaw.
 * @evidence contracts/development/testing.md#behavioral-verification Reads actual forward, reverse and straight lean values and the posed bank transform. Compares rotation, translation and scale.
 * @evidence contracts/development/testing.md#independent-expectations At 2 m/s, curvature `g/4` gives lateral acceleration `g` and a 45 degree lean. The bank and yaw are separate quarter turns, so their half-angle quaternions fix the expected composition.
 */
export function test_archetypes_internal_trajectory_lean(): void {
  const state: trajectory.IState = {
    distance: 0,
    speed: 2,
    progress: 0,
    curvature: AutoMovieEngineGravity.STANDARD / 4,
    reverse: false,
    placement: {
      translation: { x: 2, y: 3, z: 4 },
      rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
      scale: { x: 1, y: 1, z: 1 },
    },
  };
  TestValidator.predicate(
    "forward balance angle",
    nclose(trajectory.lean(state), 45, 45 * ANGLE_ROUNDING),
  );
  TestValidator.predicate(
    "reversing flips the balance",
    nclose(
      trajectory.lean({ ...state, reverse: true }),
      -45,
      45 * ANGLE_ROUNDING,
    ),
  );
  TestValidator.equals(
    "straight trajectory",
    trajectory.lean({ ...state, curvature: 0 }),
    0,
  );
  const bank: typeof state.placement = trajectory.banked(state, 90);
  TestValidator.predicate(
    "local bank under yaw",
    qclose(
      bank.rotation,
      { x: -1 / 2, y: 1 / 2, z: -1 / 2, w: 1 / 2 },
      ANGLE_ROUNDING,
    ),
  );
  TestValidator.equals(
    "bank holds the track point",
    bank.translation,
    state.placement.translation,
  );
  TestValidator.equals("bank is rigid", bank.scale, { x: 1, y: 1, z: 1 });
}
