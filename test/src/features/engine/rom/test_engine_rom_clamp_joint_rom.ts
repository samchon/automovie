import {
  AutoMovieEngineKinematics,
  AutoMovieEngineViolationCollector,
} from "@automovie/engine";
import type {
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * The cap pull is closed to the joint resolution, a hundredth of a degree of
 * swing (`AutoMovieEngineRomTolerance`); its landing agrees to that.
 */
const CAP: number = 0.01;

/** Flexion 10..90 and twist -30..30. */
const RANGE: IAutoMovieJointConstraint = {
  flexion: { min: 10, max: 90 },
  abduction: null,
  twist: { min: -30, max: 30 },
};

/** A pose with the given flexion and twist. */
function pose(flexion: number, twist: number): IAutoMovieJointPose {
  return {
    bone: "leftLowerArm",
    flexion,
    abduction: null,
    twist,
  };
}

/**
 * `prepareClampJointRom` clamps angles to declared intervals and an optional swing
 * cone.
 *
 * Scenarios:
 *
 * 1. A zero below the interval 10..90 moves to 10, and 200 moves to 90.
 * 2. Twist 50 moves to 30 and -50 to -30.
 * 3. Angles inside their intervals are unchanged.
 * 4. Under a 100 degree swing cap, a 90/90 corner (swing 120) is scaled to equal
 *    angles f with 2 acos(cos^2(f/2)) = 100, i.e. f = 2 acos(sqrt(cos 50)); a
 *    pose inside the cap is unchanged; a lone flexion 150, with abduction null
 *    or 0, is pulled to 100 and a null axis stays null.
 * 5. A box that excludes neutral keeps its own bound after the cap pull: flexion
 *    10..90 with abduction 90 under a 20 degree cap stays at or above 10, and
 *    the result validates, as does the mirrored max < 0 box.
 * 6. An immobile axis is forced to 0 and the lone flexion is pulled to 100.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names both interval ends, unchanged interior, cone projection, null and immobile axes, and boxes excluding neutral.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public Kinematics.prepareClampJointRom with authored bounds and joint records, comparing interval results directly and checking gated box feasibility.
 * @evidence contracts/development/testing.md#independent-expectations Clipping each scalar gives the literal bounds. At an equal-angle cone corner, the half-angle quaternion equation gives 2 acos(sqrt(cos 50 degrees)). Lone flexion lands at 100, and each neutral-excluding box retains its signed limit.
 */
export function test_engine_rom_clamp_joint_rom(): void {
  const clampHinge = AutoMovieEngineKinematics.prepareClampJointRom(
    "leftLowerArm",
    RANGE,
  );
  TestValidator.equals(
    "flexion",
    [
      clampHinge(pose(0, 0)).flexion,
      clampHinge(pose(200, 0)).flexion,
    ],
    [10, 90],
  );
  TestValidator.equals(
    "twist",
    [
      clampHinge(pose(45, 50)).twist,
      clampHinge(pose(45, -50)).twist,
    ],
    [30, -30],
  );
  TestValidator.equals(
    "inside",
    clampHinge(pose(45, 20)),
    pose(45, 20),
  );
  const cone: IAutoMovieJointConstraint = {
    flexion: { min: -180, max: 180 },
    abduction: { min: -180, max: 180 },
    twist: null,
    swingDeg: 100,
  };
  const clampCone = AutoMovieEngineKinematics.prepareClampJointRom(
    "leftUpperArm",
    cone,
  );
  function swung(
    flexion: number | null,
    abduction: number | null,
  ): IAutoMovieJointPose {
    return {
      bone: "leftUpperArm",
      flexion,
      abduction,
      twist: null,
    };
  }
  const equal: number =
    (2 * Math.acos(Math.sqrt(Math.cos((50 * Math.PI) / 180))) * 180) / Math.PI;
  const corner: IAutoMovieJointPose = clampCone(swung(90, 90));
  TestValidator.predicate(
    "a corner scaled onto the cap",
    nclose(corner.flexion!, equal, CAP) &&
      nclose(corner.abduction!, equal, CAP),
  );
  TestValidator.equals(
    "inside the cap",
    clampCone(swung(30, 30)),
    swung(30, 30),
  );
  const resting: IAutoMovieJointPose = clampCone(swung(150, null));
  const zero: IAutoMovieJointPose = clampCone(swung(150, 0));
  TestValidator.predicate(
    "a lone axis past the cap",
    nclose(resting.flexion!, 100, CAP) &&
      resting.abduction === null &&
      nclose(zero.flexion!, 100, CAP),
  );
  function valid(
    joint: IAutoMovieJointPose,
    constraint: IAutoMovieJointConstraint,
  ): boolean {
    const collector: AutoMovieEngineViolationCollector =
      new AutoMovieEngineViolationCollector();
    AutoMovieEngineKinematics.prepareValidateJointRom(joint.bone, constraint)(
      joint,
      "$input",
      collector,
    );
    return collector.items.length === 0;
  }
  const above: IAutoMovieJointConstraint = {
    flexion: { min: 10, max: 90 },
    abduction: { min: -90, max: 90 },
    twist: null,
    swingDeg: 20,
  };
  const below: IAutoMovieJointConstraint = {
    flexion: { min: -90, max: 90 },
    abduction: { min: -90, max: -10 },
    twist: null,
    swingDeg: 20,
  };
  const pulledAbove = AutoMovieEngineKinematics.prepareClampJointRom(
    "leftUpperArm",
    above,
  )(swung(10, 90));
  const pulledBelow = AutoMovieEngineKinematics.prepareClampJointRom(
    "leftUpperArm",
    below,
  )(swung(90, -10));
  // Orthogonal turns obey cos(cap/2) = cos(flexion/2) * cos(abduction/2).
  const otherAngle: number =
    (360 / Math.PI) * Math.acos(Math.cos(Math.PI / 18) / Math.cos(Math.PI / 36));
  TestValidator.predicate(
    "boxes that exclude neutral",
    nclose(pulledAbove.flexion!, 10, CAP) &&
      nclose(pulledAbove.abduction!, otherAngle, CAP) &&
      valid(pulledAbove, above) &&
      nclose(pulledBelow.abduction!, -10, CAP) &&
      nclose(pulledBelow.flexion!, otherAngle, CAP) &&
      valid(pulledBelow, below),
  );
  const hinge: IAutoMovieJointPose = AutoMovieEngineKinematics.prepareClampJointRom(
    "leftUpperArm",
    {
      flexion: { min: -180, max: 180 },
      abduction: null,
      twist: null,
      swingDeg: 100,
    },
  )(swung(150, 30));
  TestValidator.predicate(
    "an immobile axis",
    nclose(hinge.abduction!, 0, CAP) && nclose(hinge.flexion!, 100, CAP),
  );
}
