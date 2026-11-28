import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalJointAxis,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { PhysicalTolerance } from "../../internal/PhysicalTolerance";

/**
 * How far a projected joint may stand past its maximum after one step, radians:
 * the step's 1e-5 s times rates of order a thousand radians a second in
 * rounding, under 1e-8.
 */
const PROJECTED: number = 1e-8;

/**
 * Motor intent respects the actual differential of compound twist limits.
 *
 * Scenarios:
 *
 * 1. A bend at a transverse limit rejects outward coupled velocity, including
 *    quaternion sign equivalence.
 * 2. An interior velocity remains unchanged, and a full-turn axis remains free.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Explains coupled boundary projection for compound twist and equivalent quaternion signs, while interior and full-turn axes remain free.
 * @evidence contracts/development/testing.md#behavioral-verification Projects an outward bend at a transverse limit and repeats with the quaternion negated, an interior fixture and a full-turn limit.
 * @evidence contracts/development/testing.md#independent-expectations The independently perturbed compound coordinate goes outward before projection. The projected derivative stays tangent and the unconstrained command stays equal.
 */
export function test_engine_physics_project_physical_joint_velocity(): void {
  const axis: IAutoMoviePhysicalJointAxis = {
    axis: "y",
    minimum: -0.7,
    maximum: 0.7,
    stiffness: 10,
    damping: 1,
    maximumTorque: 10,
    channel: "transverse",
  };
  const raw: IAutoMovieQuaternion = {
    x: Math.tan(1.1),
    y: Math.tan(0.35),
    z: Math.tan(0.2),
    w: 1,
  };
  const norm: number = Math.hypot(raw.x, raw.y, raw.z, raw.w);
  const current: IAutoMovieQuaternion = {
    x: raw.x / norm,
    y: raw.y / norm,
    z: raw.z / norm,
    w: 1 / norm,
  };
  const requested: IAutoMovieVector3 = { x: 5, y: 0, z: 0 };
  const dt: number = 1e-5;
  const axes: IAutoMoviePhysicalJointAxis[] = [
    axis,
    ...(["x", "z"] as const).map(
      (coordinate: "x" | "z"): IAutoMoviePhysicalJointAxis => ({
        ...axis,
        axis: coordinate,
        minimum: -Math.PI,
        maximum: Math.PI,
      }),
    ),
  ];
  const projected: IAutoMovieVector3 =
    AutoMovieEnginePhysics.projectPhysicalJointVelocity(
      current,
      axes,
      requested,
      dt,
    );
  const opposite: IAutoMovieVector3 =
    AutoMovieEnginePhysics.projectPhysicalJointVelocity(
      { x: -current.x, y: -current.y, z: -current.z, w: -current.w },
      axes,
      requested,
      dt,
    );
  function advance(velocity: IAutoMovieVector3): number {
    const speed: number = AutoMovieEngineVector3.length(velocity);
    const after: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.fromAxisAngle(
        AutoMovieEngineVector3.scale(velocity, 1 / speed),
        (speed * dt * 180) / Math.PI,
      ),
      current,
    );
    return 2 * Math.atan2(after.y, after.w);
  }
  TestValidator.predicate(
    "plain bend velocity drives the transverse coordinate outside its bound",
    advance(requested) > axis.maximum + PhysicalTolerance.CONVERGED,
  );
  TestValidator.predicate(
    "projected intent is tangent to the compound boundary",
    advance(projected) <= axis.maximum + PROJECTED &&
      Math.abs(projected.x - requested.x) > 0.1,
  );
  TestValidator.predicate(
    "quaternion sign cannot change the velocity policy",
    AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(projected, opposite),
    ) < PhysicalTolerance.ACCUMULATED,
  );
  const free: IAutoMovieVector3 =
    AutoMovieEnginePhysics.projectPhysicalJointVelocity(
      AutoMovieEngineQuaternion.identity(),
      [{ ...axis, minimum: -Math.PI, maximum: Math.PI }],
      requested,
      dt,
    );
  const interior: IAutoMovieVector3 =
    AutoMovieEnginePhysics.projectPhysicalJointVelocity(
      AutoMovieEngineQuaternion.identity(),
      [axis],
      requested,
      dt,
    );
  TestValidator.predicate(
    "interior and full-turn intent stay unchanged",
    AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(free, requested),
    ) < PhysicalTolerance.ACCUMULATED &&
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(interior, requested),
      ) < PhysicalTolerance.ACCUMULATED,
  );
}
