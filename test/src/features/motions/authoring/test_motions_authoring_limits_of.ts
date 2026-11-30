import { AutoMovieEngineDefaultHumanoidRom } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLimits,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanLimits } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanLimits";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * A body's joint ranges are its rig's constraints, else the engine's default
 * humanoid table, each axis as an interval and a missing axis locked.
 *
 * On a trained m-average performer:
 *
 * 1. Every constrained bone is listed once, with its flexion, abduction and
 *    twist intervals as the rig's constraint or the default table states them
 *    (`min` to `minimum`, `max` to `maximum`).
 * 2. An axis the joint lacks is locked at 0: the elbow's abduction, while its
 *    twist is the forearm's -90 to 90 degrees.
 * 3. A ball joint gated by swing and twist (the shoulder) reports the
 *    swing-twist interval as its twist.
 * 4. A bone with no constraint anywhere is free and absent.
 * 5. A rig constraint on a bone replaces the default table's: an elbow
 *    narrowed to 0..90 degrees of flexion reads 0..90.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the source, the locked axes, the swing-twist reading, the free bones and the override.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the ranges through the owner for the fixture body and a body with one override.
 * @evidence contracts/development/testing.md#independent-expectations Each range is read from the rig's constraint or the engine's table directly, and the override's interval is the test's own.
 */
export async function test_motions_authoring_limits_of(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const limits: IAutoMovieMotionHumanLimits = AutoMovieMotionHumanLimits.of(
    motionActionContext(body, {}),
  );
  const seen: Set<AutoMovieHumanoidBone> = new Set();
  let matched: boolean = true;
  let free: AutoMovieHumanoidBone | undefined;
  for (const bone of body.skeleton.bones) {
    if (seen.has(bone.bone)) continue;
    seen.add(bone.bone);
    const constraint: IAutoMovieJointConstraint | null =
      bone.constraint ?? AutoMovieEngineDefaultHumanoidRom[bone.bone] ?? null;
    const joint: IAutoMovieMotionHumanLimits.IJoint | undefined =
      limits.joints[bone.bone];
    if (constraint === null) {
      free ??= bone.bone;
      matched &&= joint === undefined;
      continue;
    }
    const twist = constraint.swingTwist?.twist ?? constraint.twist;
    matched &&=
      joint !== undefined &&
      same(joint.flexion, constraint.flexion) &&
      same(joint.abduction, constraint.abduction) &&
      same(joint.twist, twist);
  }
  TestValidator.predicate(
    "every constrained bone reads its constraint, and every free bone is absent",
    matched,
  );
  TestValidator.predicate(
    "the elbow's missing abduction is locked at 0 and its twist is the forearm's",
    limits.joints.leftLowerArm !== undefined &&
      limits.joints.leftLowerArm.abduction.minimum === 0 &&
      limits.joints.leftLowerArm.abduction.maximum === 0 &&
      limits.joints.leftLowerArm.twist.minimum === -90 &&
      limits.joints.leftLowerArm.twist.maximum === 90 &&
      AutoMovieEngineDefaultHumanoidRom.leftLowerArm?.abduction === null,
  );
  const shoulder = AutoMovieEngineDefaultHumanoidRom.leftUpperArm;
  TestValidator.predicate(
    "the shoulder's twist is its swing-twist interval",
    shoulder?.swingTwist !== undefined &&
      shoulder.swingTwist !== null &&
      limits.joints.leftUpperArm?.twist.minimum ===
        shoulder.swingTwist.twist.min &&
      limits.joints.leftUpperArm?.twist.maximum ===
        shoulder.swingTwist.twist.max,
  );
  TestValidator.predicate(
    "the fixture has a free bone, which is absent",
    free === undefined || limits.joints[free] === undefined,
  );

  const narrowed: IAutoMovieMotionHumanBody = {
    ...body,
    skeleton: {
      ...body.skeleton,
      bones: body.skeleton.bones.map(
        (bone: IAutoMovieBone): IAutoMovieBone =>
          bone.bone === "leftLowerArm"
            ? {
                ...bone,
                constraint: {
                  flexion: { min: 0, max: 90 },
                  abduction: null,
                  twist: null,
                },
              }
            : bone,
      ),
    },
  };
  const overridden: IAutoMovieMotionHumanLimits = AutoMovieMotionHumanLimits.of(
    motionActionContext(narrowed, {}),
  );
  TestValidator.predicate(
    "a rig constraint replaces the default table's",
    overridden.joints.leftLowerArm?.flexion.minimum === 0 &&
      overridden.joints.leftLowerArm?.flexion.maximum === 90,
  );
}

function same(
  range: IAutoMovieMotionHumanLimits.IRange,
  interval: { min: number; max: number } | null,
): boolean {
  return interval === null
    ? range.minimum === 0 && range.maximum === 0
    : range.minimum === interval.min && range.maximum === interval.max;
}
