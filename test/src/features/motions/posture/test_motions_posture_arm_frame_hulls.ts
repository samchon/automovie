import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { HUMAN_ARM_DIMENSIONS } from "../../../../../packages/motions/src/internal/arm-trajectory/kinematics/HUMAN_ARM_DIMENSIONS";
import { HUMAN_ARM_SURFACE_PROBE } from "../../../../../packages/motions/src/internal/arm-contact/surface/HUMAN_ARM_SURFACE_PROBE";
import { prepareHumanArmShapeGap } from "../../../../../packages/motions/src/internal/arm-shape/HumanArmShapes";
import { prepareDecodeHumanArm } from "../../../../../packages/motions/src/internal/arm-placement/prepareDecodeHumanArm";
import { prepareHumanArmFrame } from "../../../../../packages/motions/src/internal/arm-trajectory/kinematics/prepareHumanArmFrame";
import { prepareHumanArmSetup } from "../../../../../packages/motions/src/internal/arm-trajectory/kinematics/prepareHumanArmSetup";
import {
  prepareHumanArmTrajectoryContext,
} from "../../../../../packages/motions/src/internal/arm-trajectory/prepareHumanArmTrajectoryContext";
import { preparePlaceHumanArm } from "../../../../../packages/motions/src/internal/arm-placement/preparePlaceHumanArm";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import type { IContext as IHumanArmTrajectoryModelContext } from "../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory-model/IContext";
import { prepareDeepest as humanArmTrajectoryPairsPrepareDeepest } from "../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory-pairs/prepareDeepest";

/**
 * Two partner hulls share a carrier bone, pose, vertex count and box bounds.
 * Their opposed diagonal faces put the same real arm probe outside one hull and
 * inside the other. A copied record of the first hull still aliases it. Both
 * orders keep separate shape and corner parts. Only the declared rest's part
 * belongs to the rest set, and the other hull obstructs the arm.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes equal coarse geometry, opposite signed clearance and the duplicate alias.
 * @evidence contracts/development/testing.md#behavioral-verification Builds both orderings through the trajectory context and reads the placed frame, corners, exact distances and collision pairs.
 * @evidence contracts/development/testing.md#independent-expectations The tetrahedra's opposite diagonal planes give signed distances of minus one half and plus two and one half half-widths divided by the normal's length.
 */
export async function test_motions_posture_arm_frame_hulls(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const pose: IAutoMoviePose = motionActionContext(body, {}).entry.pose;
  const setup: IAutoMovieMotionHumanArmGeometry.ISetup = prepareHumanArmSetup(
    body,
    "left",
  );
  const coordinates: number[] = new Array<number>(HUMAN_ARM_DIMENSIONS).fill(0);
  const own: IAutoMovieMotionHumanArmGeometry.IPlaced = preparePlaceHumanArm(
    setup,
  )(prepareHumanArmFrame(setup, true)({ pose, others: [] }))(coordinates);
  const point: IAutoMovieVector3 = own.probes[HUMAN_ARM_SURFACE_PROBE]![0];
  const h: number = 1 / 16;
  const placed: IAutoMovieRigidTransform = {
    position: { x: point.x + h / 2, y: point.y + h / 2, z: point.z + h / 2 },
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  function hull(sign: number): IAutoMovieMotionHumanColliders.IPlaced {
    return {
      bone: "rightLowerArm",
      pose: placed,
      shapes: [
        {
          id: "partner-forearm",
          kind: "hull",
          material: "rubber",
          transform: {
            position: { x: 0, y: 0, z: 0 },
            rotation: AutoMovieEngineQuaternion.identity(),
          },
          points: [
            { x: sign * h, y: sign * h, z: sign * h },
            { x: -sign * h, y: sign * h, z: sign * h },
            { x: sign * h, y: -sign * h, z: sign * h },
            { x: sign * h, y: sign * h, z: -sign * h },
          ],
        },
      ],
    };
  }
  const resting = hull(1);
  const copy = hull(1);
  const obstacle = hull(-1);
  for (const others of [
    [resting, obstacle, copy, resting],
    [obstacle, resting, copy, resting],
  ]) {
    const context: IHumanArmTrajectoryModelContext =
      prepareHumanArmTrajectoryContext(body, ["left"])({
        body,
        times: [0],
        bases: [{ pose, others, rests: [copy] }],
        arms: [
          {
            side: "left",
            rest: prepareDecodeHumanArm(setup)(coordinates),
            sites: [undefined],
          },
        ],
        still: true,
      });
    const frame: IAutoMovieMotionHumanArmGeometry.IFrame =
      context.frames[0]![0]!;
    const foreign = frame.shapes.flatMap((shape, i) =>
      shape.part >= body.tangle.parts.length ? [i] : [],
    );
    TestValidator.equals(
      "first representative of each distinct partner hull",
      foreign.map((i) => frame.shapes[i]!.shape),
      others.slice(0, 2).map((segment) => segment.shapes[0]),
    );
    const first = resting === others[0] ? foreign[0]! : foreign[1]!;
    const second = obstacle === others[0] ? foreign[0]! : foreign[1]!;
    const restedPart = frame.shapes[first]!.part;
    const obstaclePart = frame.shapes[second]!.part;
    TestValidator.equals(
      "only the copied rest's original part is rested",
      [...frame.resting],
      [restedPart],
    );
    TestValidator.predicate(
      "both hulls contribute body corners",
      [restedPart, obstaclePart].every((part) =>
        frame.body.some((corner) => corner.part === part),
      ),
    );
    TestValidator.predicate(
      "the probe is outside the declared rest and inside the other hull",
      nclose(
        prepareHumanArmShapeGap(frame, first)(point, point),
        (2.5 * h) / Math.sqrt(3),
        1e-12,
      ) &&
        nclose(
          prepareHumanArmShapeGap(frame, second)(point, point),
          (-0.5 * h) / Math.sqrt(3),
          1e-12,
        ),
    );
    const arm = preparePlaceHumanArm(setup)(frame)(coordinates);
    TestValidator.predicate(
      "the trajectory reports the independent obstruction",
      Array.from(
        humanArmTrajectoryPairsPrepareDeepest(context, 0)(0)(arm),
      ).some((pair) => pair.shape === second && pair.short > 0 && !pair.rested),
    );
  }
}
