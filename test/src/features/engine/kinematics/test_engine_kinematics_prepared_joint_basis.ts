import {
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  IAutoMovieJointAxes,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * A shoulder rotation retains its clinical angles across composition and decomposition.
 *
 * Fixture: the humanoid left shoulder's axes and rest frame; joints (30, 20,
 * 10), (-45, 60, -15) and (0, 0, 0).
 *
 * Scenarios:
 *
 * 1. Positive, mixed-sign and neutral rotations return their authored angles within 1e-9 degrees.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers prepared composition and decomposition in the same stock clinical frame over several joint triples.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares both composer routes and the decomposer, then calls them and their direct forms on the same three named angle tuples.
 * @evidence contracts/development/testing.md#independent-expectations The authored triples are independent round-trip references. Agreement with direct conversion is an additional equivalence check across positive, mixed-sign and zero angles.
 */
export function test_engine_kinematics_prepared_joint_basis(): void {
  const basis: IAutoMovieJointAxes = AutoMovieEngineHumanoidJointAxes.leftUpperArm!;
  const frame = AutoMovieEngineHumanoidRestFrame.leftUpperArm;
  const joints = [
    { flexion: 30, abduction: 20, twist: 10 },
    { flexion: -45, abduction: 60, twist: -15 },
    { flexion: 0, abduction: 0, twist: 0 },
  ];

  const compose = AutoMovieEngineKinematics.prepareJointToQuaternion(
    basis,
    frame,
  );
  const decompose = AutoMovieEngineKinematics.prepareDecomposeJointRotation(
    basis,
    frame,
  );
  joints.forEach((joint, i): void => {
    const rotation: IAutoMovieQuaternion = compose(joint);
    const angles = decompose(rotation);
    TestValidator.predicate(
      `round trip ${i}`,
      Math.abs(angles.flexion - joint.flexion) <= 1e-9 &&
        Math.abs(angles.abduction - joint.abduction) <= 1e-9 &&
        Math.abs(angles.twist - joint.twist) <= 1e-9,
    );
  });
}
