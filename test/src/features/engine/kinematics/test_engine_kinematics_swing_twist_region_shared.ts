import {
  AutoMovieEngineDefaultHumanoidRom,
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineSwingTwistBasis,
  AutoMovieEngineSwingTwistRange,
} from "@automovie/engine";
import type {
  IAutoMovieJointConstraint,
  IAutoMovieJointRotationFrame,
  IAutoMoviePreparedJointRotationFrame,
  IAutoMovieSwingTwistBasis,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * The default humanoid preparations share a region. A custom constraint
 * prepares the radius table in its own input frame.
 *
 * Scenarios:
 *
 * 1. The default shoulder prepared from the canonical records and from its
 *    humanoid bone name shares one region.
 * 2. A custom shoulder capped at 60 degrees uses its prepared swing basis.
 *    Its region carries the custom constraint and no ray exceeds the cap.
 */
export function test_engine_kinematics_swing_twist_region_shared(): void {
  const constraint: IAutoMovieJointConstraint =
    AutoMovieEngineDefaultHumanoidRom.leftUpperArm!;
  const joint: IAutoMovieJointRotationFrame = {
    axes: AutoMovieEngineHumanoidJointAxes.leftUpperArm!,
    frame: AutoMovieEngineHumanoidRestFrame.leftUpperArm,
  };
  const swing: IAutoMovieSwingTwistBasis.IBasis =
    AutoMovieEngineSwingTwistBasis.of(joint.axes);
  const capped: IAutoMovieJointConstraint = {
    ...constraint,
    swingTwist: { ...constraint.swingTwist!, reach: 60 },
  };
  const narrowed: IAutoMoviePreparedJointRotationFrame =
    AutoMovieEngineSwingTwistRange.prepare(
      "leftUpperArm",
      { ...joint, swing },
      capped,
    );
  const canonical: IAutoMoviePreparedJointRotationFrame =
    AutoMovieEngineSwingTwistRange.prepare("leftUpperArm", joint, constraint);
  TestValidator.predicate(
    "both default preparations share one region",
    AutoMovieEngineSwingTwistRange.humanoid("leftUpperArm", constraint)
      ?.region === canonical.region,
  );
  TestValidator.predicate(
    "custom preparation keeps the supplied basis",
    narrowed.swing === swing,
  );
  TestValidator.predicate(
    "the capped region carries the custom constraint",
    narrowed.region.constraint === capped,
  );
  TestValidator.predicate(
    "the custom reach cap applies to every ray",
    narrowed.region.table.every((radius: number): boolean => radius <= 60),
  );
  TestValidator.predicate(
    "the default constraint reaches farther than the custom cap",
    canonical.region.greatest > 60,
  );
}
