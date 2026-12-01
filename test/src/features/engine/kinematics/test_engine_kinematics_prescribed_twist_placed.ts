import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionKinematics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieSeededChainFit,
  IAutoMovieSkeleton,
  IAutoMovieSwivelNear,
  IAutoMovieTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * A prescribed hinged arm whose seed carries a twist takes that twist, clamped
 * to the forearm's range, with no solve: a caller placing a limb between keys
 * reads the twist from its prepared curve, as it reads the swivel. The arm
 * starts straight on +Z, with a fixed shoulder and wrist, and the forearm turns
 * about Z within ±90 degrees. The demand is Rz(0.02°) Ry(0.277 rad), whose
 * solved twist would be its axial share, 0.02 degrees.
 *
 * Scenarios:
 *
 * 1. A seed twist of 20 degrees places the forearm at exactly 20, not at the
 *    demand's share.
 * 2. A seed twist of 120 degrees places it at the range's end, 90.
 * 3. A seed twist of -35 degrees, read after the others, places it at exactly
 *    -35.
 */
export function test_engine_kinematics_prescribed_twist_placed(): void {
  const axes: IAutoMovieJointAxes = {
    flexion: { x: 1, y: 0, z: 0 },
    abduction: { x: 0, y: 1, z: 0 },
    twist: { x: 0, y: 0, z: 1 },
  };
  const fixed: IAutoMovieJointConstraint = {
    flexion: null,
    abduction: null,
    twist: null,
  };
  function rest(z: number): IAutoMovieTransform {
    return {
      translation: { x: 0, y: 0, z },
      rotation: AutoMovieEngineQuaternion.identity(),
      scale: { x: 1, y: 1, z: 1 },
    };
  }
  const skeleton: IAutoMovieSkeleton = {
    id: "prescribed-twist-placed",
    bones: [
      { bone: "rightUpperArm", parent: null, rest: rest(0), constraint: fixed },
      {
        bone: "rightLowerArm",
        parent: "rightUpperArm",
        rest: rest(1),
        constraint: {
          flexion: { min: 0, max: 135 },
          abduction: null,
          twist: { min: -90, max: 90 },
        },
      },
      {
        bone: "rightHand",
        parent: "rightLowerArm",
        rest: rest(1),
        constraint: fixed,
      },
    ],
  };
  const fit: AutoMovieEngineMotionKinematics.ISeededChainFitWorkspace =
    AutoMovieEngineMotionKinematics.prepareSeededChainFit({
      skeleton,
      pose: { skeleton: skeleton.id, root: null, joints: [] },
      chain: {
        upper: "rightUpperArm",
        lower: "rightLowerArm",
        effector: "rightHand",
      },
      topology: AutoMovieEngineKinematics.indexSkeletonTopology(skeleton),
      jointAxes: {
        rightUpperArm: axes,
        rightLowerArm: { ...axes, twistPlacement: "distal" },
        rightHand: axes,
      },
      effectorRotation: AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.fromAxisAngle(axes.twist, 0.02),
        AutoMovieEngineQuaternion.fromAxisAngle(
          axes.abduction,
          (0.277 * 180) / Math.PI,
        ),
      ),
    });
  function placed(twist: number): number | null | undefined {
    const near: IAutoMovieSwivelNear = {
      swivel: 0,
      branch: 0,
      tolerance: 0.01,
      prescribed: true,
      twist,
    };
    const result: IAutoMovieSeededChainFit =
      AutoMovieEngineMotionKinematics.solveSeededChainFit(
        fit,
        { x: 0, y: 0, z: 2 },
        near,
      );
    return result.pose.joints.find(
      (joint: IAutoMovieJointPose): boolean => joint.bone === "rightLowerArm",
    )?.twist;
  }

  // 1.
  TestValidator.equals(
    "a seed twist inside the range is placed",
    placed(20),
    20,
  );

  // 2.
  TestValidator.equals(
    "a seed twist beyond the range is clamped to its end",
    placed(120),
    90,
  );

  // 3.
  TestValidator.equals(
    "a later read places its own seed twist",
    placed(-35),
    -35,
  );
}
