import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { prepareHumanArmAnglesAngles } from "../../../../../packages/motions/src/internal/arm-placement/prepareHumanArmAnglesAngles";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../../../../packages/motions/src/internal/body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { IHumanArmTrajectoryContextProblem } from "../../../../../packages/motions/src/internal/arm-trajectory/kinematics/IHumanArmTrajectoryContextProblem";
import {
  prepareHumanArmTrajectoryContext,
} from "../../../../../packages/motions/src/internal/arm-trajectory/prepareHumanArmTrajectoryContext";
import { prepareHumanArmTrajectoryEvaluate } from "../../../../../packages/motions/src/internal/arm-trajectory/solver/prepareHumanArmTrajectoryEvaluate";
import { prepareResolveHumanPosture } from "../../../../../packages/motions/src/internal/body-kinematics/prepareResolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import type { IContext as IHumanArmTrajectoryModelContext } from "../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory-model/IContext";

/**
 * A part an external segment declares pressed on it may sink into it to the
 * declared depth, rigid or not; every other part keeps the segment's surface.
 *
 * The average man stands with his right arm hanging. A small rigid box sits 2
 * mm inside the tip of his right index distal phalanx, along the phalanx, and
 * nowhere near any other part of the arm. The arm is read at rest, a still
 * configuration, as the planner reads a held instant.
 *
 * Scenarios:
 *
 * 1. With nothing pressed, the box's surface refuses the fingertip: the reading's
 *    worst excess passes the planner's tolerance.
 * 2. With the index distal declared pressed on the box to a pad's 1.83 mm, the
 *    same rest is admitted.
 * 3. With only the thumb's distal declared pressed, the index distal still reads
 *    the box's surface and the rest is refused as in 1.
 */
export async function test_motions_posture_arm_pressed_external(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: { rightUpperArm: [0, ABDUCTION, 0] },
    limbs: {},
  };
  const pose: IAutoMoviePose = prepareResolveHumanPosture(body)(standing).pose;
  const rest: IAutoMovieMotionHumanArmAngles.IAngles =
    prepareHumanArmAnglesAngles("right")(pose);

  // The index distal capsule's tip sphere, in the world.
  const bone: IAutoMovieResolvedBone =
    body.poseResolution.resolveMap(pose)[
      AutoMovieEngineBoneIndex.rightIndexDistal
    ]!;
  const capsule: Extract<IAutoMoviePhysicalShape, { kind: "capsule" }> =
    body.profile.segments
      .find(
        (s: IAutoMoviePhysicalSegment): boolean =>
          s.bone === "rightIndexDistal",
      )!
      .shapes.find(
        (
          s: IAutoMoviePhysicalShape,
        ): s is Extract<IAutoMoviePhysicalShape, { kind: "capsule" }> =>
          s.kind === "capsule",
      )!;
  const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    bone.worldRotation,
    capsule.transform.rotation,
  );
  const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(turn, {
    x: 0,
    y: 1,
    z: 0,
  });
  const tip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.add(
      bone.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(
        bone.worldRotation,
        capsule.transform.position,
      ),
    ),
    AutoMovieEngineVector3.scale(axis, capsule.halfLength),
  );
  const box: IAutoMoviePhysicalShape = {
    id: "box",
    material: "wood",
    kind: "box",
    halfExtents: { x: HALF, y: HALF, z: HALF },
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
  };
  function read(pressed?: readonly AutoMovieHumanoidBone[]): number {
    const external: IAutoMovieMotionHumanColliders.IExternal = {
      subject: "support",
      part: "top",
      pose: {
        position: AutoMovieEngineVector3.add(
          tip,
          AutoMovieEngineVector3.scale(axis, capsule.radius - SUNK + HALF),
        ),
        rotation: turn,
      },
      shapes: [box],
      rigid: true,
      ...(pressed === undefined
        ? {}
        : { pressed: { bones: pressed, depth: PAD } }),
    };
    const base: IHumanArmTrajectoryContextProblem["bases"][number] = {
      pose,
      others: [],
      externals: [external],
    };
    const context: IHumanArmTrajectoryModelContext =
      prepareHumanArmTrajectoryContext(body, ["right"])({
        body,
        times: [0, 0.5, 1],
        bases: [base, base, base],
        ratio: (): number => 0,
        arms: [
          { side: "right", rest, sites: [undefined, undefined, undefined] },
        ],
        still: true,
      });
    const at: number[] = [...context.rest[0]!];
    return prepareHumanArmTrajectoryEvaluate(context)([[at, at, at]]).worst
      .value;
  }

  // 1. The box's surface refuses the fingertip.
  TestValidator.predicate(
    "a rigid support refuses a fingertip 2 mm inside it",
    read() > HUMAN_ARM_TRAJECTORY_TOLERANCE,
  );

  // 2. Pressed to a pad's depth, it is admitted.
  TestValidator.predicate(
    "the pressed index distal sinks 2 mm within its pad",
    read(["rightIndexDistal"]) <= HUMAN_ARM_TRAJECTORY_TOLERANCE,
  );

  // 3. Another part pressed leaves the index distal on the surface.
  TestValidator.predicate(
    "the thumb pressed leaves the index distal refused",
    read(["rightThumbDistal"]) > HUMAN_ARM_TRAJECTORY_TOLERANCE,
  );
}

/** The resting shoulder's abduction, degrees: the upper arm held off the trunk. */
const ABDUCTION: number = 15;

/**
 * The box's half size, metres: smaller than a fingertip's spacing from the next
 * finger, so only the index distal reaches it.
 */
const HALF: number = 0.004;

/**
 * How far the fingertip sits inside the box, metres: past the planner's
 * millimetre, within a pad's yield (`PAD`).
 */
const SUNK: number = 0.002;

/**
 * The depth the index pad is declared pressed to, metres: a fingertip pad's
 * yield of 1.83 mm, stored here as the case's input so the planner is read
 * against a stated depth.
 */
const PAD: number = 0.00183;
