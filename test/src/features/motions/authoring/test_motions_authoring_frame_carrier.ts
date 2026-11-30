import {
  AutoMovieEngineMotionFrame,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { stand } from "../../../../../packages/motions/src/compose/locomotion/stand";
import { AutoMovieMotionHumanFrame } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanTarget } from "../../../../../packages/motions/src/compose/internal/AutoMovieMotionHumanTarget";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/** The circle the carrier's root travels, metres. */
const RADIUS: number = 1;

/** Its angular rate on that circle, radians per second. */
const RATE: number = 2;

/** The carrier's heading rate, degrees per second. */
const TURN: number = 40;

/**
 * The frame owner reads the acting performer's root on its carrier with its
 * motion, composes offsets, places default places and refuses a prop no hand
 * holds.
 *
 * Scenarios:
 *
 * 1. Over a carrier whose root runs a 1 m circle at 2 rad/s while it turns at 40
 *    degrees per second, the root's sample matches the circle's closed-form
 *    velocity and acceleration and the heading's angular velocity within the
 *    central difference's O(h²) bound. A carrier that states its own frame is
 *    read exactly as stated.
 * 2. An offset of the root reads as the root composed with the offset, and the
 *    same offset read relative to the root is the offset itself.
 * 3. The default place `ahead` is the place's own point with its outward normal as
 *    the frame's +Y.
 * 4. A held prop no hand holds at the entry is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the carrier's circle, its turn, the offset, the default place and the refused held prop.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public frame owner on a context whose carrier moves by closed form, and on stated frames.
 * @evidence contracts/development/testing.md#independent-expectations Velocity, acceleration and angular velocity are the circle's and the heading's derivatives; the offset's composition and the place's point come from rigid-transform algebra and the place table.
 */
export async function test_motions_authoring_frame_carrier(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rest: IAutoMovieMotionHumanPosture = stand.posture(
    body,
    { x: 0, y: 0, z: 0 },
    0,
  );
  function circling(seconds: number): IAutoMovieMotionHumanPosture {
    return {
      ...rest,
      root: {
        x: RADIUS * Math.cos(RATE * seconds),
        y: rest.root.y,
        z: RADIUS * Math.sin(RATE * seconds),
      },
      yaw: TURN * seconds,
    };
  }
  const base: IAutoMovieMotionHumanActionContext<object> = motionActionContext(
    body,
    {},
    { subject: "a", posture: rest },
  );
  const context: IAutoMovieMotionHumanActionContext<object> = {
    ...base,
    carrier: { name: "walk", posture: circling },
  };

  // 1. The root's motion against the circle's and the heading's derivatives.
  const t: number = 0.7;
  const read: IAutoMovieMotionFrameSample = AutoMovieMotionHumanFrame.sample(
    context,
    { target: { type: "root" }, seconds: t },
  );
  const h: number = AutoMovieEngineMotionFrame.STEP;
  const omega: number = (TURN * Math.PI) / 180;
  const velocity: IAutoMovieVector3 = {
    x: -RADIUS * RATE * Math.sin(RATE * t),
    y: 0,
    z: RADIUS * RATE * Math.cos(RATE * t),
  };
  const acceleration: IAutoMovieVector3 = {
    x: -RADIUS * RATE * RATE * Math.cos(RATE * t),
    y: 0,
    z: -RADIUS * RATE * RATE * Math.sin(RATE * t),
  };
  TestValidator.predicate(
    "the root's place is the carrier's",
    vclose(read.transform.position, circling(t).root, 1e-12),
  );
  TestValidator.predicate(
    "the root's motion is the circle's and the heading's",
    vclose(read.velocity, velocity, h * h * RADIUS * RATE ** 3) &&
      vclose(read.acceleration, acceleration, h * h * RADIUS * RATE ** 4) &&
      vclose(read.angularVelocity, { x: 0, y: omega, z: 0 }, 1e-9),
  );
  const stated: IAutoMovieMotionFrameSample = {
    transform: read.transform,
    velocity: { x: 1, y: 2, z: 3 },
    angularVelocity: { x: 0, y: 4, z: 0 },
    acceleration: { x: 5, y: 6, z: 7 },
  };
  const exact: IAutoMovieMotionFrameSample = AutoMovieMotionHumanFrame.sample(
    {
      ...context,
      carrier: {
        name: "walk",
        posture: circling,
        frame: (): IAutoMovieMotionFrameSample => stated,
      },
    },
    { target: { type: "root" }, seconds: t },
  );
  TestValidator.predicate(
    "a carrier's own frame is read as stated",
    exact.velocity === stated.velocity &&
      exact.acceleration === stated.acceleration &&
      exact.angularVelocity === stated.angularVelocity,
  );

  // 2. An offset of the root, read absolutely and relative to the root.
  const offset: IAutoMovieRigidTransform = {
    position: { x: 0.1, y: 0.4, z: 0.3 },
    rotation: AutoMovieEngineQuaternion.fromAxisAngle({ x: 1, y: 0, z: 0 }, 25),
  };
  const root: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(context, {
    target: { type: "root" },
    seconds: t,
  });
  const composed: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
    context,
    {
      target: { type: "offset", of: { type: "root" }, transform: offset },
      seconds: t,
    },
  );
  TestValidator.predicate(
    "an offset is the root composed with it",
    vclose(
      composed.position,
      AutoMovieEngineVector3.add(
        root.position,
        AutoMovieEngineQuaternion.rotateVector(root.rotation, offset.position),
      ),
      1e-12,
    ),
  );
  const relative: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.relative(
    context,
    {
      target: { type: "offset", of: { type: "root" }, transform: offset },
      in: { type: "root" },
      seconds: t,
    },
  );
  TestValidator.predicate(
    "an offset read relative to its base is itself",
    vclose(relative.position, offset.position, 1e-12) &&
      nclose(
        Math.abs(
          relative.rotation.x * offset.rotation.x +
            relative.rotation.y * offset.rotation.y +
            relative.rotation.z * offset.rotation.z +
            relative.rotation.w * offset.rotation.w,
        ),
        1,
        1e-12,
      ),
  );

  // 3. The default place ahead of the performer.
  const ahead: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(base, {
    target: { type: "place", name: "ahead" },
    seconds: 0,
  });
  const expected = AutoMovieMotionHumanTarget.fallback(
    body,
    rest,
    AutoMovieMotionHumanTarget.DEFAULTS.ahead,
  );
  TestValidator.predicate(
    "the place `ahead` is its point, its normal +Y",
    vclose(ahead.position, expected.point, 1e-12) &&
      vclose(
        AutoMovieEngineQuaternion.rotateVector(ahead.rotation, {
          x: 0,
          y: 1,
          z: 0,
        }),
        AutoMovieEngineVector3.normalize(expected.normal),
        1e-12,
      ),
  );

  // 4. A held prop no hand holds.
  TestValidator.predicate(
    "a prop no hand holds is refused",
    ((): boolean => {
      try {
        AutoMovieMotionHumanFrame.at(base, {
          target: { type: "held", prop: "cup" },
          seconds: 0,
        });
        return false;
      } catch (error: unknown) {
        return (
          error instanceof AutoMovieMotionHumanRefusal &&
          error.axis === "target.prop"
        );
      }
    })(),
  );
}
