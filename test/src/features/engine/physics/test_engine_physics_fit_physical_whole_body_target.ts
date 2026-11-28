import {
  AutoMovieEnginePhysicalSimulation,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieFitPhysicalWholeBodyTarget,
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalJointAxis,
  IAutoMoviePhysicalSegment,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMoviePhysicalProfile as P,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { PhysicalModelFixtures } from "../../internal/PhysicalModelFixtures";
import { PhysicalTolerance } from "../../internal/PhysicalTolerance";

/**
 * A whole body held on one support reaches a goal its free limb alone cannot,
 * inside every ROM and without moving the contact.
 *
 * Scenarios:
 *
 * 1. Rerooting inverts exactly the joints on the path to the held segment and
 *    mirrors their ranges; other joints are shared unchanged.
 * 2. The polygon man's right ankle cannot reach a goal 1.35 m high and 0.55 m
 *    ahead by its own leg: hip flexion stops at 120 degrees, 133 degrees away
 *    from straight down.
 * 3. Holding the left ankle and freeing the left leg and trunk, the pelvis tilts
 *    and the same goal is reached within 5 mm.
 * 4. Every original joint stays inside its declared ROM, its anchors coincide, and
 *    the held contact point does not move.
 * 5. A declared shin approach turns the shin toward it, and the report splits the
 *    point and approach residuals; the fit is local, so a weighted approach
 *    trades point error for direction.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes rerooting for a held contact, reach from additional joints, original range and anchor limits, and the optional approach direction.
 * @evidence contracts/development/testing.md#behavioral-verification Fits the same ankle target first with a single leg and then with the pelvis and opposite leg free, tests approach weighting and verifies the restored joint tree.
 * @evidence contracts/development/testing.md#independent-expectations The ankle target requires 133° against the lone hip's 120° limit. Whole-body motion reaches within 5 mm while declared anchors and the planted point remain fixed.
 */
export function test_engine_physics_fit_physical_whole_body_target(): void {
  const { profile } = PhysicalModelFixtures.stickman();
  const neutral: Record<string, IAutoMovieRigidTransform> = Object.fromEntries(
    profile.segments.map(
      (s: IAutoMoviePhysicalSegment): [string, IAutoMovieRigidTransform] => [
        s.bone,
        structuredClone(s.neutral),
      ],
    ),
  );

  // Rerooting on the left shank inverts its knee and hip only.
  const rerooted: P = AutoMovieEnginePhysics.rerootPhysicalProfile(
    profile,
    "leftLowerLeg",
  );
  const changed: string[] = rerooted.joints
    .filter(
      (joint: IAutoMoviePhysicalJoint, k: number): boolean =>
        joint !== profile.joints[k],
    )
    .map((joint: IAutoMoviePhysicalJoint): string => joint.id);
  const original: IAutoMoviePhysicalJoint = profile.joints.find(
    (joint: IAutoMoviePhysicalJoint): boolean => joint.id === "leftUpperLeg",
  )!;
  const hip: IAutoMoviePhysicalJoint = rerooted.joints.find(
    (joint: IAutoMoviePhysicalJoint): boolean => joint.id === "leftUpperLeg",
  )!;
  TestValidator.equals(
    "inverted path",
    changed.sort((a: string, b: string): number => a.localeCompare(b)),
    ["leftLowerLeg", "leftUpperLeg"],
  );
  TestValidator.predicate(
    "inverted hip",
    hip.parent === "leftUpperLeg" &&
      hip.child === "hips" &&
      hip.axes.every(
        (axis: IAutoMoviePhysicalJointAxis, k: number): boolean =>
          axis.minimum === -original.axes[k]!.maximum &&
          axis.maximum === -original.axes[k]!.minimum,
      ),
  );

  const ankle: IAutoMovieVector3 = { x: 0, y: -0.396, z: 0 };
  const contact: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    neutral.leftLowerLeg!.position,
    ankle,
  );
  const goal: IAutoMovieVector3 = { x: -0.126, y: 1.35, z: -0.55 };
  function fit(
    bones: string[],
    approach?: NonNullable<
      Parameters<
        typeof AutoMovieEnginePhysicalSimulation.fitWholeBodyTarget
      >[0]["goal"]["approach"]
    >,
  ): IAutoMovieFitPhysicalWholeBodyTarget.IResult {
    return AutoMovieEnginePhysicalSimulation.fitWholeBodyTarget({
      profile,
      targets: neutral,
      support: {
        bone: "leftLowerLeg",
        point: contact,
        normal: { x: 0, y: 1, z: 0 },
        minimum: -0.5,
        maximum: 0.5,
      },
      bones,
      goal: {
        bone: "rightLowerLeg",
        localPoint: ankle,
        point: goal,
        ...(approach ? { approach } : {}),
      },
      iterations: 64,
      tolerance: 1e-4,
    });
  }
  const legOnly: IAutoMovieFitPhysicalWholeBodyTarget.IResult = fit([
    "rightUpperLeg",
    "rightLowerLeg",
  ]);
  const whole: IAutoMovieFitPhysicalWholeBodyTarget.IResult = fit([
    "leftLowerLeg",
    "leftUpperLeg",
    "spine",
    "rightUpperLeg",
    "rightLowerLeg",
  ]);
  TestValidator.predicate(
    `the free leg alone falls short (${legOnly.position} m)`,
    legOnly.position > 0.02,
  );
  TestValidator.predicate(
    `the whole body reaches (${whole.position} m)`,
    whole.position < 0.005,
  );
  inspect(whole.targets);

  // A declared shin direction, turned forward and up, pulls the fit toward it.
  const direction: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
    x: 0,
    y: 0.5,
    z: -1,
  });
  const approached: IAutoMovieFitPhysicalWholeBodyTarget.IResult = fit(
    ["leftLowerLeg", "leftUpperLeg", "spine", "rightUpperLeg", "rightLowerLeg"],
    { localDirection: { x: 0, y: -1, z: 0 }, direction, weight: 0.02 },
  );
  function shin(targets: Record<string, IAutoMovieRigidTransform>): number {
    return AutoMovieEngineVector3.dot(
      AutoMovieEngineQuaternion.rotateVector(targets.rightLowerLeg!.rotation, {
        x: 0,
        y: -1,
        z: 0,
      }),
      direction,
    );
  }
  TestValidator.predicate(
    `approach followed (${shin(whole.targets)} -> ${shin(approached.targets)})`,
    shin(approached.targets) > shin(whole.targets) + 0.05 &&
      Math.abs(
        approached.residual -
          Math.hypot(approached.position, approached.approach),
      ) < PhysicalTolerance.ROUNDING,
  );
  inspect(approached.targets);

  /** Anchors, ROM and the held contact, measured on the original tree. */
  function inspect(targets: Record<string, IAutoMovieRigidTransform>): void {
    const failures: string[] = [];
    for (const joint of profile.joints) {
      const parent: IAutoMovieRigidTransform = targets[joint.parent]!;
      const child: IAutoMovieRigidTransform = targets[joint.child]!;
      const a: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        parent.position,
        AutoMovieEngineQuaternion.rotateVector(
          parent.rotation,
          joint.parentFrame.position,
        ),
      );
      const b: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        child.position,
        AutoMovieEngineQuaternion.rotateVector(
          child.rotation,
          joint.childFrame.position,
        ),
      );
      if (
        AutoMovieEngineVector3.length(AutoMovieEngineVector3.subtract(a, b)) >
        PhysicalTolerance.ACCUMULATED
      )
        failures.push(`${joint.id}: anchor`);
      if (
        AutoMovieEnginePhysics.measurePhysicalJointLimits(
          joint,
          parent,
          child,
        ).some(
          (
            coordinate: ReturnType<
              typeof AutoMovieEnginePhysics.measurePhysicalJointLimits
            >[number],
          ): boolean => coordinate.violation > PhysicalTolerance.ACCUMULATED,
        )
      )
        failures.push(`${joint.id}: ROM`);
    }
    const held: IAutoMovieRigidTransform = targets.leftLowerLeg!;
    const moved: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.add(
          held.position,
          AutoMovieEngineQuaternion.rotateVector(held.rotation, ankle),
        ),
        contact,
      ),
    );
    if (moved > PhysicalTolerance.ACCUMULATED)
      failures.push(`contact moved ${moved} m`);
    TestValidator.equals("anchored, admitted and held", failures, []);
  }
}
