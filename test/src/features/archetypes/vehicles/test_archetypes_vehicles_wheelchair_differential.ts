import {
  AutoMovieArchetypeCourse,
  AutoMovieArchetypeFrame,
  AutoMovieArchetypeWheelchair,
} from "@automovie/archetypes";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * Compare a timed wheelchair's wheel travel with its heading sweep.
 *
 * Scenarios:
 *
 * 1. A timed wheelchair's differential travel follows its heading sweep on
 *    shuffled reads.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the timed wheelchair's differential rotation on shuffled reads.
 * @evidence contracts/development/testing.md#behavioral-verification Samples both wheelchair wheels on shuffled seeks and compares their differential with the observed heading sweep.
 * @evidence contracts/development/testing.md#independent-expectations The difference between the wheelchair's wheel distances is its track width times the swept heading.
 */
export function test_archetypes_vehicles_wheelchair_differential(): void {
  const chair: ReturnType<typeof AutoMovieArchetypeWheelchair.create> =
    AutoMovieArchetypeWheelchair.create({
      kind: "selfPropelled",
    });
  const plan: AutoMovieArchetypeCourse.IPlan = AutoMovieArchetypeCourse.timed(
    "wheelchair",
    [
      { seconds: 0, x: 0, z: 0 },
      { seconds: 1, x: 0.15, z: 1 },
      { seconds: 2, x: 0.6, z: 2 },
      { seconds: 3, x: 1.35, z: 3 },
    ],
  );
  const moving: ReturnType<typeof AutoMovieArchetypeWheelchair.ride> =
    AutoMovieArchetypeWheelchair.ride(chair, plan);
  const track: number =
    chair.affordance("leftSpin").frame.translation.x -
    chair.affordance("rightSpin").frame.translation.x;
  const before: ReturnType<typeof AutoMovieArchetypeFrame.axis> =
    AutoMovieArchetypeFrame.axis(plan.at(0).placement, "z");
  for (const seconds of [2.7, 0.17, 1.5, 0.17]) {
    const row: ReturnType<typeof moving.at> = moving.at(seconds);
    const forward: ReturnType<typeof AutoMovieArchetypeFrame.axis> =
      AutoMovieArchetypeFrame.axis(row.placement, "z");
    const swept: number =
      Math.atan2(forward.x, forward.z) - Math.atan2(before.x, before.z);
    const degrees: number =
      (track * swept * 360) / (Math.PI * chair.dimensions.wheelDiameter!);
    TestValidator.predicate(
      `the wheelchair tracks the continuous heading at ${seconds}`,
      nclose(
        wrapped(
          row.archetype.travel("rightSpin") - row.archetype.travel("leftSpin"),
        ),
        wrapped(degrees),
        1e-9,
      ),
    );
  }
}

/** Wrap a material degree measurement into the articulation range. */
function wrapped(degrees: number): number {
  return ((degrees % 360) + 360) % 360;
}
