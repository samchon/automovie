import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { humanSettledJoints } from "../../../../../packages/motions/src/internal/body-kinematics/humanSettledJoints";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/**
 * `humanSettledJoints` is the set of joints whose range clamp gives back the
 * record it issued, so a displayed pose's final clamp may keep them: a joint
 * with no range or a box range, or a swing cone anchored at zero (each of its
 * axes' ranges holding zero), but neither a swing-twist joint nor a cone
 * anchored off zero, and never a digit or a toe, which later writers set.
 *
 * The body is built whole (`humanFixtureBody`) for its skeleton's ranges.
 *
 * Scenarios, the average man's skeleton:
 *
 * 1. No digit or toe is settled.
 * 2. Every other bone is settled exactly when its range is absent, a box, or a
 *    cone whose flexion and abduction ranges both hold zero, and is not a
 *    swing-twist joint.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines which rig joints retain a projected pose through the final clamp and which remain later-writer-owned.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the settled set from a complete rig and classifies each bone using its actual authored constraint.
 * @evidence contracts/development/testing.md#independent-expectations Absent and boxed ranges and zero-containing cones are admitted. Digits, toes, off-origin cones and swing-twist constraints are distinct excluded cases.
 */
export async function test_motions_posture_settled_joints(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const settled: readonly AutoMovieHumanoidBone[] = humanSettledJoints(
    body.skeleton,
  );
  function holds(range: { min: number; max: number } | null): boolean {
    return range === null || (range.min <= 0 && range.max >= 0);
  }

  // 1. Digits and toes.
  TestValidator.predicate(
    "no digit or toe",
    [...settled].every(
      (bone: AutoMovieHumanoidBone): boolean => !WRITTEN.test(bone),
    ),
  );

  // 2. The rule.
  TestValidator.predicate(
    "settled by its range",
    body.skeleton.bones
      .filter((bone: IAutoMovieBone): boolean => !WRITTEN.test(bone.bone))
      .every((bone: IAutoMovieBone): boolean => {
        const range: ReturnType<
          typeof AutoMovieEngineKinematics.getConstraint
        > = AutoMovieEngineKinematics.getConstraint(
          bone.bone,
          bone.constraint ?? null,
        );
        const expected: boolean =
          range === null ||
          ((range.swingTwist === undefined || range.swingTwist === null) &&
            (range.swingDeg === undefined ||
              range.swingDeg === null ||
              (holds(range.flexion) && holds(range.abduction))));
        return settled.includes(bone.bone) === expected;
      }),
  );
}

/** The digits and toes, written after the limbs outside the clamp. */
const WRITTEN: RegExp = /(Thumb|Index|Middle|Ring|Little|Toes)/u;
