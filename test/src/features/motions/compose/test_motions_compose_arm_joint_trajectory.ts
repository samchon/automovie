import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanReach } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanBend } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBend";
import type { IHumanArmJointTrajectoryInput } from "../../../../../packages/motions/src/internal/arm-joint-tracks/IHumanArmJointTrajectoryInput";
import {
  prepareHumanArmJointCarry,
} from "../../../../../packages/motions/src/internal/arm-trajectory/prepareHumanArmJointCarry";
import {
  prepareHumanArmJointTrajectory,
} from "../../../../../packages/motions/src/internal/arm-joint-tracks/prepareHumanArmJointTrajectory";
import { prepareHumanArmJointTrajectoryCarrier } from "../../../../../packages/motions/src/internal/arm-joint-tracks/prepareHumanArmJointTrajectoryCarrier";
import { preparePoseBones } from "../../../../../packages/motions/src/internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../../../../packages/motions/src/internal/body-kinematics/prepareResolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";

/** Rounding of one shared joint-space carry and one quintic, degrees. */
const ROUNDING: number = 1e-9;

/** The stretch the arm is carried over, seconds. */
const STRETCH: readonly [number, number] = [0, 1];

/**
 * `motionHumanArmJointTrajectory` solves a joint-space carry
 * (`motionHumanArmJointCarry`) once at knots AutoKnots places over the
 * stretch (`prepareHumanAdaptiveKnots`) and joins each arm's angles through
 * them by the minimum-jerk knot trajectory; a plan's `carrier` carries by the
 * joint-space carry until its `prepare` reads the knots through the plan's own
 * posture.
 *
 * The average man's left hand is carried from where it hangs toward 0.2 m up
 * and forward, its share rising linearly over 1 s.
 *
 * Scenarios:
 *
 * 1. At 0.5 s, a knot (the first sweep's midpoint of the uniform knots at 0.4 and
 *    0.6 s), the trajectory shows the carry of that second, the arm's goal
 *    dropped.
 * 2. At share 1 the posture is returned as it is, the goal for the display; at 0
 *    the trajectory is at the held angles.
 * 3. A carrier carries by the joint-space carry before its preparation and by the
 *    trajectory after it.
 *
 * The body is built whole (`humanFixtureBody`): the carry resolves the whole
 * posture and clears the arm against the body's colliders, reading its pose
 * rig, limb chains, ROM projection and collider bones.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names prepared knots, wrist-goal ownership at both ends and the carrier's transition from cold posing to the prepared trajectory.
 * @evidence contracts/development/testing.md#behavioral-verification Builds a joint trajectory for one supported arm reach and queries it at its endpoints and an interior knot, comparing direct carry and the carrier's prepared read.
 * @evidence contracts/development/testing.md#independent-expectations The explicit held shoulder angles fix the start and the supplied posture fixes terminal identity. The midpoint comparison exercises shared carry behavior at a knot, and the absent wrist goal proves the prepared joint pose owns that sample.
 */
export async function test_motions_compose_arm_joint_trajectory(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };
  const rest: IAutoMoviePose = prepareResolveHumanPosture(body)(standing).pose;
  const hang: IAutoMovieVector3 = preparePoseBones(body)(
    rest,
  )[AutoMovieEngineBoneIndex.leftHand]!.worldPosition;
  const held: Partial<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanArmAngles.IAngles>
  > = { left: AutoMovieMotionHumanReach.prepareAngles("left")(rest) };
  const reaching: IAutoMovieMotionHumanPosture = {
    ...standing,
    limbs: {
      leftArm: {
        point: { x: hang.x, y: hang.y + 0.2, z: hang.z + 0.2 },
        bend: AutoMovieMotionHumanBend.prepareHang(body, "left")(standing),
      },
    },
  };
  function input(seconds: number): IHumanArmJointTrajectoryInput {
    return {
      posture: reaching,
      sides: ["left"],
      held,
      weight: seconds,
    };
  }
  const trajectory = prepareHumanArmJointTrajectory(
    body,
    [{ start: STRETCH[0], end: STRETCH[1] }],
    input,
  );
  const carried: IAutoMovieMotionHumanPosture = prepareHumanArmJointCarry(body)(
    reaching,
    held,
    0.5,
  );
  function same(
    a: IAutoMovieMotionHumanPosture,
    b: IAutoMovieMotionHumanPosture,
  ): boolean {
    return (["leftUpperArm", "leftLowerArm", "leftHand"] as const).every(
      (bone: "leftUpperArm" | "leftLowerArm" | "leftHand"): boolean =>
        [0, 1, 2].every((i: number): boolean =>
          nclose(a.joints[bone]![i]!, b.joints[bone]![i]!, ROUNDING),
        ),
    );
  }

  // 1. At a knot.
  const middle: IAutoMovieMotionHumanPosture = trajectory(0.5, reaching, 0.5);
  TestValidator.predicate(
    "a knot shows the carry of its second",
    same(middle, carried) && middle.limbs.leftArm === undefined,
  );

  // 2. The ends.
  const start: IAutoMovieMotionHumanPosture = trajectory(0, reaching, 0);
  TestValidator.predicate(
    "the ends hold the angles and return the goal",
    trajectory(1, reaching, 1) === reaching &&
      [0, 1, 2].every((i: number): boolean =>
        nclose(start.joints.leftUpperArm![i]!, held.left!.upper[i]!, ROUNDING),
      ),
  );

  // 3. A carrier.
  const carrier = prepareHumanArmJointTrajectoryCarrier(body);
  const before = carrier.carry(input(0.5));
  const prepared = carrier.prepare([STRETCH], input, () => reaching);
  TestValidator.predicate(
    "the carrier carries cold, then by its trajectory",
    same(before, carried) &&
      same(prepared(0.25, reaching, 0.25), trajectory(0.25, reaching, 0.25)),
  );
}
