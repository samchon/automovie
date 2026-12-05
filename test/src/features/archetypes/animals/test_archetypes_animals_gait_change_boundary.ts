import {
  AutoMovieArchetypeQuadruped,
  type AutoMovieArchetypeQuadrupedBody as Body,
} from "@automovie/archetypes";
import { AutoMovieEngineGravity } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { calledQuadrupedChange } from "../../../../../packages/archetypes/src/internal/quadruped-gait/calledQuadrupedChange";
import { pointQuadrupedChange } from "../../../../../packages/archetypes/src/internal/quadruped-gait/pointQuadrupedChange";
import { nclose } from "../../internal/nclose";

/** Roundoff in SI threshold arithmetic with these metre/kilogram inputs. */
const SPEED_ROUNDOFF: number = 32 * Number.EPSILON;

/**
 * Gait changes use independent reference laws and direction-sensitive edges.
 *
 * Scenarios:
 * 1. At the 1.38 m reference, Griffin's Froude criterion and Heglund and
 *    Taylor's 170 kg anchor independently give walk/trot and trot/canter
 *    transition speeds for the same supplied hip and mass.
 * 2. The equine up edge is strict. A speed in the overlap retains whichever
 *    gait was already established and the down edge is strict as well.
 * 3. The canine authored speed, with zero hysteresis, selects the faster
 *    gait exactly at the boundary from either side.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines the reference gait transitions, strict equine edges, hysteresis overlap and the canine exact boundary.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the actual gait-boundary and selection routines with ascending, descending and formerly selected cases. Exercises the exact canine boundary from both sides.
 * @evidence contracts/development/testing.md#independent-expectations Uses the fixture's 1.38 metre and 170 kg references with independently stated transition rules. The authored overlap preserves whichever gait is active, and zero hysteresis follows the faster branch at equality.
 */
export function test_archetypes_animals_gait_change_boundary(): void {
  const horse: AutoMovieArchetypeQuadruped.ISpecies = AutoMovieArchetypeQuadruped.SPECIES.horse;
  const dimensions: Partial<Record<Body.Dimension, number>> = {
    withersHeight: 1.38,
    mass: 170,
  };
  const hip: number = 0.9;
  const walk: number = Math.sqrt(0.35 * AutoMovieEngineGravity.STANDARD * hip);
  TestValidator.predicate(
    "Froude and mass reduce to their independent reference values",
    nclose(
      pointQuadrupedChange(horse, "walk", "trot", dimensions, hip),
      walk,
      SPEED_ROUNDOFF,
    ) &&
      nclose(
        pointQuadrupedChange(horse, "trot", "canter", dimensions, hip),
        5,
        SPEED_ROUNDOFF,
      ),
  );
  const lower: number = walk - 0.2;
  const upper: number = walk + 0.2;
  TestValidator.equals(
    "equality at the upper physical threshold holds walk",
    calledQuadrupedChange(horse, upper, "walk", dimensions, hip),
    "walk",
  );
  TestValidator.equals(
    "a speed above that threshold enters trot",
    calledQuadrupedChange(horse, upper + 0.001, "walk", dimensions, hip),
    "trot",
  );
  TestValidator.equals(
    "equality at the lower physical threshold holds trot",
    calledQuadrupedChange(horse, lower, "trot", dimensions, hip),
    "trot",
  );
  TestValidator.equals(
    "a speed below the lower threshold returns to walk",
    calledQuadrupedChange(horse, lower - 0.001, "trot", dimensions, hip),
    "walk",
  );
  for (const previous of ["walk", "trot"] as const)
    TestValidator.equals(
      `the open overlap retains ${previous}`,
      calledQuadrupedChange(horse, walk, previous, dimensions, hip),
      previous,
    );

  const dog: AutoMovieArchetypeQuadruped.ISpecies = AutoMovieArchetypeQuadruped.SPECIES.dog;
  for (const previous of ["walk", "trot"] as const) {
    TestValidator.equals(
      `the canine 2.69 m/s boundary selects trot from ${previous}`,
      calledQuadrupedChange(dog, 2.69, previous, dimensions, hip),
      "trot",
    );
    TestValidator.equals(
      `the preceding speed selects walk from ${previous}`,
      calledQuadrupedChange(dog, 2.689, previous, dimensions, hip),
      "walk",
    );
  }
}
