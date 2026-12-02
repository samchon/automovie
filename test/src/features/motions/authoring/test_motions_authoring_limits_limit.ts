import type { IAutoMovieMotionHumanRange } from "@automovie/interface";
import { AutoMovieMotionHumanLimits } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * Pins the default clinical endpoint for each direction and the absent results.
 *
 * Scenarios:
 *
 * 1. The upper arm reads both endpoints of all three clinical intervals, and
 *    the hand's abduction distinguishes the positive abduction and flexion axes.
 * 2. The pelvis has no entry and the forearm's abduction axis is locked.
 * 3. The forearm can flex to 150 degrees and has zero extension allowance.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names all six directional reads and the three reasons a limit can be absent.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the package export with typed bone names and directions, without an occurrence or rig fixture.
 * @evidence contracts/development/testing.md#independent-expectations Uses the upper-arm, hand and forearm constants and the pelvis omission from `AutoMovieEngineDefaultHumanoidRom`. The upper arm's clinical twist differs from its swing-twist gate. Endpoint selection performs no arithmetic, so the tolerance is zero.
 */
export function test_motions_authoring_limits_limit(): void {
  const check = (
    props: IAutoMovieMotionHumanRange.ILimit,
    expected: number | null,
  ): void => {
    const actual: number | null = AutoMovieMotionHumanLimits.limit(props);
    TestValidator.predicate(
      `${props.bone} ${props.motion} has limit ${expected}`,
      expected === null
        ? actual === null
        : actual !== null && nclose(actual, expected, 0),
    );
  };

  check({ bone: "leftUpperArm", motion: "flexion" }, 180);
  check({ bone: "leftUpperArm", motion: "extension" }, -60);
  check({ bone: "leftUpperArm", motion: "abduction" }, 180);
  check({ bone: "leftUpperArm", motion: "adduction" }, -30);
  check({ bone: "leftUpperArm", motion: "external" }, 90);
  check({ bone: "leftUpperArm", motion: "internal" }, -90);
  check({ bone: "leftHand", motion: "abduction" }, 20);
  check({ bone: "hips", motion: "flexion" }, null);
  check({ bone: "leftLowerArm", motion: "abduction" }, null);
  check({ bone: "leftLowerArm", motion: "flexion" }, 150);
  check({ bone: "leftLowerArm", motion: "extension" }, null);
}
