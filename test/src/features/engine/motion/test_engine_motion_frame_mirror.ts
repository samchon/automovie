import {
  AutoMovieEngineMotionFrame,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTarget,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { vclose } from "../../internal/vclose";

/** The circle the cart's root runs, metres, and its rate, radians a second. */
const R: number = 3;
const OMEGA: number = 0.8;

/**
 * `AutoMovieEngineMotionFrame` reads a target's reflection in a mirror: its
 * origin reflected in the plane through the mirror's origin square to its +Y,
 * its axes reflected with X negated again, so the frame stays a proper
 * rotation, and its motion reflected with it.
 *
 * Scenarios:
 *
 * 1. A tilted, turned frame reflected in a fixed mirror has the reflected
 *    origin `p − 2((p − c)·n)n`, +Y and +Z the reflections of its own and +X
 *    the reflection negated.
 * 2. In a fixed mirror, a root whose reader answers `rate` keeps exact
 *    derivatives: velocity and acceleration reflected by H = I − 2nnᵀ,
 *    angular velocity by −H.
 * 3. Without a reader rate, the reflection's derivatives are the central
 *    differences within their O(h²) bound of the same closed forms.
 * 4. A fixed point seen in a mirror that rides the circling, turning cart has
 *    the velocity −2(ḋn + dṅ), with d = (p − c)·n, ṅ = ω × n and
 *    ḋ = −v_c·n + (p − c)·ṅ, within the central differences' bound.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the reflected frame, the exact and differenced rates and the moving mirror.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public frame evaluator on mirror targets over a circling entity.
 * @evidence contracts/development/testing.md#independent-expectations Expected frames and rates are the reflection formula applied by hand to the circle's closed-form frame and derivatives.
 */
export function test_engine_motion_frame_mirror(): void {
  const h: number = AutoMovieEngineMotionFrame.STEP;
  const mirror: IAutoMovieRigidTransform = {
    position: { x: 0.5, y: 1, z: 5 },
    rotation: AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, 25),
      AutoMovieEngineQuaternion.fromAxisAngle({ x: 1, y: 0, z: 0 }, -80),
    ),
  };
  const n: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    mirror.rotation,
    { x: 0, y: 1, z: 0 },
  );
  const H = (v: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieEngineVector3.subtract(
      v,
      AutoMovieEngineVector3.scale(n, 2 * AutoMovieEngineVector3.dot(v, n)),
    );
  const axis = (q: IAutoMovieQuaternion, x: number, y: number, z: number) =>
    AutoMovieEngineQuaternion.rotateVector(q, { x, y, z });

  // 1. The reflected frame.
  const frame: IAutoMovieRigidTransform = {
    position: { x: 1.2, y: 1.6, z: 2.1 },
    rotation: AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, 70),
      AutoMovieEngineQuaternion.fromAxisAngle({ x: 1, y: 0, z: 0 }, 30),
    ),
  };
  const seen: IAutoMovieRigidTransform = AutoMovieEngineMotionFrame.transform(
    scope(null),
    {
      type: "mirror",
      of: { type: "world", transform: frame },
      plane: { type: "world", transform: mirror },
    },
    0,
  );
  const depth: number = AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.subtract(frame.position, mirror.position),
    n,
  );
  TestValidator.predicate(
    "the origin is reflected and the axes reflected with X negated again",
    vclose(
      seen.position,
      AutoMovieEngineVector3.subtract(
        frame.position,
        AutoMovieEngineVector3.scale(n, 2 * depth),
      ),
      1e-12,
    ) &&
      vclose(
        axis(seen.rotation, 1, 0, 0),
        AutoMovieEngineVector3.scale(H(axis(frame.rotation, 1, 0, 0)), -1),
        1e-12,
      ) &&
      vclose(axis(seen.rotation, 0, 1, 0), H(axis(frame.rotation, 0, 1, 0)), 1e-12) &&
      vclose(axis(seen.rotation, 0, 0, 1), H(axis(frame.rotation, 0, 0, 1)), 1e-12),
  );

  // 2. Exact rates through a fixed mirror.
  const target: IAutoMovieMotionFrameTarget.IEntity = {
    type: "mirror",
    of: { type: "root" },
    plane: { type: "world", transform: mirror },
  };
  const t: number = 0.9;
  const base: IAutoMovieMotionFrameSample = circle(t);
  const exact: IAutoMovieMotionFrameSample = AutoMovieEngineMotionFrame.sample(
    scope(true),
    target,
    t,
  );
  TestValidator.predicate(
    "a fixed mirror reflects the reader's rates exactly",
    vclose(exact.velocity, H(base.velocity), 1e-12) &&
      vclose(exact.acceleration, H(base.acceleration), 1e-12) &&
      vclose(
        exact.angularVelocity,
        AutoMovieEngineVector3.scale(H(base.angularVelocity), -1),
        1e-12,
      ),
  );

  // 3. Differenced rates through a fixed mirror.
  const bound: number = R * OMEGA ** 3 * h * h;
  const differenced: IAutoMovieMotionFrameSample =
    AutoMovieEngineMotionFrame.sample(scope(null), target, t);
  TestValidator.predicate(
    "without a reader rate the differences match within their bound",
    vclose(differenced.velocity, H(base.velocity), bound) &&
      vclose(differenced.acceleration, H(base.acceleration), bound * OMEGA) &&
      vclose(
        differenced.angularVelocity,
        AutoMovieEngineVector3.scale(H(base.angularVelocity), -1),
        bound,
      ),
  );

  // 4. A moving mirror.
  const tilt: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
    { x: 0, y: 0, z: 1 },
    -60,
  );
  const point: IAutoMovieVector3 = { x: 0.4, y: 1.5, z: -0.8 };
  const moving: IAutoMovieMotionFrameSample = AutoMovieEngineMotionFrame.sample(
    scope(true),
    {
      type: "mirror",
      of: {
        type: "world",
        transform: { position: point, rotation: AutoMovieEngineQuaternion.identity() },
      },
      plane: {
        type: "offset",
        of: { type: "root" },
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: tilt },
      },
    },
    t,
  );
  const normal: IAutoMovieVector3 = axis(
    AutoMovieEngineQuaternion.multiply(base.transform.rotation, tilt),
    0,
    1,
    0,
  );
  const turning: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    base.angularVelocity,
    normal,
  );
  const arm: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    point,
    base.transform.position,
  );
  const d: number = AutoMovieEngineVector3.dot(arm, normal);
  const rate: number =
    -AutoMovieEngineVector3.dot(base.velocity, normal) +
    AutoMovieEngineVector3.dot(arm, turning);
  TestValidator.predicate(
    "a point in a moving mirror moves by the reflection's derivative",
    vclose(
      moving.velocity,
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(normal, rate),
          AutoMovieEngineVector3.scale(turning, d),
        ),
        -2,
      ),
      4 * (R + 2) * OMEGA ** 3 * h * h,
    ),
  );
}

/*
 * The cart's root circles the origin in the XZ plane from +X toward +Z,
 * turning with its heading: angular velocity −ω ŷ.
 */
function circle(seconds: number): IAutoMovieMotionFrameSample {
  const theta: number = OMEGA * seconds;
  return {
    transform: {
      position: { x: R * Math.cos(theta), y: 0, z: R * Math.sin(theta) },
      rotation: AutoMovieEngineQuaternion.fromAxisAngle(
        { x: 0, y: 1, z: 0 },
        (-theta * 180) / Math.PI,
      ),
    },
    velocity: {
      x: -R * OMEGA * Math.sin(theta),
      y: 0,
      z: R * OMEGA * Math.cos(theta),
    },
    angularVelocity: { x: 0, y: -OMEGA, z: 0 },
    acceleration: {
      x: -R * OMEGA ** 2 * Math.cos(theta),
      y: 0,
      z: -R * OMEGA ** 2 * Math.sin(theta),
    },
  };
}

/*
 * The cart, the scope's actor; `analytic` makes its reader answer `rate` for
 * the root.
 */
function scope(analytic: true | null): IAutoMovieMotionEntityReader.IScope {
  const reader: IAutoMovieMotionEntityReader = {
    entity: "cart",
    root: (seconds: number): IAutoMovieRigidTransform =>
      circle(seconds).transform,
    link: (): IAutoMovieRigidTransform => {
      throw new Error("the cart has no links");
    },
    site: (): IAutoMovieRigidTransform => {
      throw new Error("the cart has no sites");
    },
    segment: (): IAutoMovieRigidTransform => {
      throw new Error("the cart has no links");
    },
    rate: (
      target: IAutoMovieMotionEntityReader.ITarget,
      seconds: number,
    ): IAutoMovieMotionFrameSample | null =>
      analytic !== null && target.type === "root" ? circle(seconds) : null,
    cycle: () => undefined,
    instant: (): undefined => undefined,
    claims: () => [],
    restsThrough: () => false,
  };
  return {
    actor: "cart",
    reader: (entity: string): IAutoMovieMotionEntityReader => {
      if (entity !== "cart") throw new Error(`no entity ${entity}`);
      return reader;
    },
  };
}
