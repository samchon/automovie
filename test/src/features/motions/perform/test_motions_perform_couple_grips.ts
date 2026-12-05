import { TestValidator } from "@nestia/e2e";

import { prepareCoupleHumanSimulationGrips } from "../../../../../packages/motions/src/internal/simulation-playback/prepareCoupleHumanSimulationGrips";
import type { IGrip as IPrepareCoupleHumanSimulationGripsGrip } from "../../../../../packages/motions/src/internal/simulation-playback/prepare-couple-human-simulation-grips/IGrip";

/**
 * Mutual grips couple simulated performers while both still track.
 *
 * Scenarios with mutual grips between a and b over [1, 4), between b and c
 * over [2, 5), and a one-way grip by d throughout:
 *
 * 1. At step 1 only a and b are coupled.
 * 2. At step 2 c joins through b.
 * 3. At step 3 c releases, leaving a and b coupled.
 * 4. At step 4 the a/b contact ends and nobody is coupled.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the connected grip group, the release step and the unilateral grip.
 * @evidence contracts/development/testing.md#behavioral-verification Binds one grouping reader per performer from the directed windows and samples all four at each step.
 * @evidence contracts/development/testing.md#independent-expectations The mutual pairs are a-b at step 1, a-b and b-c at step 2 and a-b at step 3. The half-open endpoint removes a-b at step 4, and d has no mutual pair.
 */
export function test_motions_perform_couple_grips(): void {
  const grips: readonly IPrepareCoupleHumanSimulationGripsGrip[] = [
    { gripper: 0, gripped: 1, start: 1, end: 4 },
    { gripper: 1, gripped: 0, start: 1, end: 4 },
    { gripper: 1, gripped: 2, start: 2, end: 5 },
    { gripper: 2, gripped: 1, start: 2, end: 5 },
    { gripper: 3, gripped: 0, start: 1, end: 5 },
  ];
  const members = ["a", "b", "c", "d"].map((subject) => ({ subject }));
  const releases: readonly number[] = [10, 10, 3, 10];
  const group = members.map((_, i) =>
    prepareCoupleHumanSimulationGrips(grips, releases, members, i),
  );
  TestValidator.equals(
    "the group of each member, in a, b, c, d order",
    [1, 2, 3, 4].map((step) => group.map((at) => at(step))),
    [
      ["grip:a,b", "grip:a,b", undefined, undefined],
      ["grip:a,b,c", "grip:a,b,c", "grip:a,b,c", undefined],
      ["grip:a,b", "grip:a,b", undefined, undefined],
      [undefined, undefined, undefined, undefined],
    ],
  );
}
