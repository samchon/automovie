import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../../../../packages/motions/src/internal/body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { IHumanArmSurfaceLiftReading } from "../../../../../packages/motions/src/internal/arm-contact/surface/IHumanArmSurfaceLiftReading";
import { prepareHumanArmSurfaceLift } from "../../../../../packages/motions/src/internal/arm-contact/surface/prepareHumanArmSurfaceLift";
import { armTrajectoryReading } from "../../internal/armTrajectoryReading";
import { nclose } from "../../internal/nclose";

/** Two multiplications, one sum and the square root in the unit 3–4–5 triangle. */
const SPHERE_ROUNDING: number = 4 * Number.EPSILON;

/**
 * The palm's allowed surface is the outward side of a convex contact site.
 * On a unit sphere, a front point one quarter metre off the site has positive
 * lift, and the sphere's 3–4–5 point has zero lift despite its lower height
 * along the original normal. From the far point positive ordinary distance
 * conceals an outward ray through the sphere. The site held 1/8 metre above
 * the surface is 2.375 metres ahead, within the model's spatial resolution.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes outward-sided palm clearance on a convex surface, including the false clear on its opposite side.
 * @evidence contracts/development/testing.md#behavioral-verification Queries an offset point, a tangent-disc point and an opposite-side ray against a unit sphere.
 * @evidence contracts/development/testing.md#independent-expectations The sphere's 3–4–5 point has zero lift, and the opposite ray intersects the authored face despite positive ordinary distance.
 */
export function test_motions_posture_arm_surface_lift(): void {
  const centre: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const normal: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const shape: NonNullable<
    Parameters<typeof prepareHumanArmSurfaceLift>[0]["shape"]
  > = {
    bone: "fixture:surface",
    part: 0,
    pose: {
      position: centre,
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    shape: armTrajectoryReading.sphere(1),
    centre,
    radius: 1,
  };
  const gap = AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(
    shape.shape,
  )(shape.pose);
  const at: Parameters<typeof prepareHumanArmSurfaceLift>[0] = {
    point: normal,
    normal,
    shape,
    gap: (p: IAutoMovieVector3): number => gap(p, p),
    normalAt: AutoMovieEngineVector3.normalize,
  };
  TestValidator.equals(
    "a point above the authored face",
    prepareHumanArmSurfaceLift(at)({ x: 0, y: 1.25, z: 0 }),
    { metres: 0.25, normal },
  );
  TestValidator.predicate(
    "the tangent disc follows the sphere's outward side",
    nclose(
      prepareHumanArmSurfaceLift(at)({ x: 0.6, y: 0.8, z: 0 })!.metres,
      0,
      SPHERE_ROUNDING,
    ),
  );
  const behind: IHumanArmSurfaceLiftReading = prepareHumanArmSurfaceLift({
    ...at,
    point: { x: 0, y: 1.125, z: 0 },
    height: 1 / 8,
  })({ x: 0, y: -1.25, z: 0 })!;
  TestValidator.equals(
    "correct towards the authored side",
    behind.normal,
    normal,
  );
  TestValidator.predicate(
    "the opposite clear point lies beyond the outward surface",
    -behind.metres >= 2.375 &&
      -behind.metres - 2.375 <= HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000,
  );
}
