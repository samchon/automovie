import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionTrajectory,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import type { IHumanForceExchangeSwing } from "../../../../../packages/motions/src/internal/force-exchange/IHumanForceExchangeSwing";
import type { IHumanForceExchangeSwingState } from "../../../../../packages/motions/src/internal/force-exchange/IHumanForceExchangeSwingState";
import { humanForceExchangeSustained } from "../../../../../packages/motions/src/internal/force-exchange/humanForceExchangeSustained";
import { prepareHumanForceExchangeEdge } from "../../../../../packages/motions/src/internal/force-exchange/prepareHumanForceExchangeEdge";
import { prepareHumanForceExchangeSite } from "../../../../../packages/motions/src/internal/force-exchange/prepareHumanForceExchangeSite";
import { prepareHumanForceExchangeSwing } from "../../../../../packages/motions/src/internal/force-exchange/prepareHumanForceExchangeSwing";
import { humanFixture } from "../../internal/fixtures/humanFixture";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/** A 0.2 m square base on the floor about the origin. */
const SQUARE: readonly IAutoMovieVector3[] = [
  { x: -0.1, y: 0, z: -0.1 },
  { x: 0.1, y: 0, z: -0.1 },
  { x: 0.1, y: 0, z: 0.1 },
  { x: -0.1, y: 0, z: 0.1 },
];

/** The engine's trajectory step, seconds. */
const STEP: number =
  AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep();

/**
 * The release's bracket, seconds: the swing bisects for the release to the
 * step's square and returns the bracket's end past it.
 */
const BRACKET: number = STEP ** 2;

/**
 * The swing's stiffness `M g r / (I_c + M r²)` for 70 kg, 10 kg m², 1 m, g =
 * 10.
 */
const K: number = (70 * 10 * 1) / (10 + 70);

/**
 * The fixed-step classical Runge-Kutta method's global error over the swing,
 * radians: fourth order, `O((ω h)⁴)` at the rate scale `ω = sqrt(K)` (Hairer,
 * Nørsett and Wanner, Solving Ordinary Differential Equations I, 2nd ed., 1993,
 * §II.3).
 */
const RK4: number = (Math.sqrt(K) * STEP) ** 4;

/**
 * The force exchange's machinery behind `AutoMovieMotionHumanForce`: a base's
 * extent along a direction, the swing over a fulcrum, and a pull's sustained
 * records.
 *
 * Scenarios:
 *
 * 1. The square base extends 0.1 m along an axis and `0.1 √2` m along its
 *    diagonal; a centre outside it, and a base of two points, extend zero.
 * 2. A torque-free swing from 0.2 rad at 0.5 rad/s releases at `π / 2` with the
 *    rate energy conservation gives, `sqrt(0.25 + 2 K cos 0.2)`; a swing driven
 *    by 40 N m to the release gains the torque's work. Readings hold at the
 *    release, and a swing falling back with no drive stalls (null).
 * 3. A 100 N pull over two grip sites is two 50 N sustained records over the
 *    window; no site gives no record.
 * 4. The same props give the same swing, sampled in forward and reverse order.
 * 5. A bone-local point 0.1 m along X in a quarter-turned bone at (1, 2, 3) is
 *    0.1 m along -Z from it in the world, and the abdomen region is placed
 *    through the same frame.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name each closed form, its inputs and the expected values.
 * @evidence contracts/development/testing.md#behavioral-verification Calls each member with authored props and reads its result.
 * @evidence contracts/development/testing.md#independent-expectations Expected values are square geometry, the work-energy theorem for a pendulum and the equal share per grip, each computed here by hand, with the integrator's error bound stated.
 */
export async function test_motions_authoring_force_exchange(): Promise<void> {
  // 1. The base's edge.
  function edge(
    centre: IAutoMovieVector3,
    direction: IAutoMovieVector3,
    support: readonly IAutoMovieVector3[] = SQUARE,
  ): number {
    return prepareHumanForceExchangeEdge(centre, support)(direction);
  }
  TestValidator.predicate(
    "the hull's extent along a direction",
    nclose(edge({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }), 0.1, 1e-12) &&
      nclose(
        edge({ x: 0, y: 1, z: 0 }, { x: Math.SQRT1_2, y: 0, z: Math.SQRT1_2 }),
        0.1 * Math.SQRT2,
        1e-12,
      ) &&
      edge({ x: 0.2, y: 1, z: 0 }, { x: 1, y: 0, z: 0 }) === 0 &&
      edge({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, SQUARE.slice(0, 2)) ===
        0,
  );

  // 2. The swing.
  function within(value: number, expected: number, slack: number): boolean {
    return value >= expected - slack && value <= expected + slack;
  }
  const free: IHumanForceExchangeSwing | null = prepareHumanForceExchangeSwing({
    mass: 70,
    inertia: 10,
    radius: 1,
    angle: 0.2,
    rate: 0.5,
    gravity: 10,
  });
  const freeRate: number = Math.sqrt(0.25 + 2 * K * Math.cos(0.2));
  const released: IHumanForceExchangeSwingState | undefined = free?.sample(
    free.release,
  );
  TestValidator.predicate(
    "the conserved swing to its release",
    free !== null &&
      nclose(free.sample(0).angle, 0.2, 1e-12) &&
      within(released!.angle, Math.PI / 2, freeRate * BRACKET + RK4) &&
      within(released!.rate, freeRate, K * BRACKET + Math.sqrt(K) * RK4) &&
      JSON.stringify(free.sample(free.release + 1)) ===
        JSON.stringify(released),
  );
  const driven: IHumanForceExchangeSwing | null = prepareHumanForceExchangeSwing(
    {
      mass: 70,
      inertia: 10,
      radius: 1,
      angle: 0.2,
      rate: 0.5,
      torque: 40,
      end: 10,
      gravity: 10,
    },
  );
  const drivenRate: number = Math.sqrt(
    0.25 + 2 * K * Math.cos(0.2) + 2 * (40 / 80) * (Math.PI / 2 - 0.2),
  );
  TestValidator.predicate(
    "the driven swing gains the torque's work",
    driven !== null &&
      driven.release < free!.release &&
      within(
        driven.sample(driven.release).rate,
        drivenRate,
        (K + 0.5) * BRACKET + Math.sqrt(K) * RK4,
      ),
  );
  TestValidator.equals(
    "a swing falling back with no drive stalls",
    prepareHumanForceExchangeSwing({
      mass: 70,
      inertia: 10,
      radius: 1,
      angle: -0.5,
      rate: 0.1,
      gravity: 10,
    }),
    null,
  );

  // 3. The sustained records.
  const pull = {
    subject: "uke",
    sites: ["sternum", { bone: "leftLowerArm", point: { x: 0, y: 0, z: 0 } }],
    direction: { x: 1, y: 0, z: 0 },
    force: 100,
    start: 1,
    end: 2,
  } as const;
  TestValidator.equals(
    "an equal share per grip",
    humanForceExchangeSustained(pull),
    pull.sites.map((at) => ({
      kind: "sustained" as const,
      subject: "uke",
      at,
      start: 1,
      end: 2,
      force: { type: "constant" as const, value: { x: 50, y: 0, z: 0 } },
    })),
  );
  TestValidator.equals(
    "no site gives no record",
    humanForceExchangeSustained({ ...pull, sites: [] }),
    [],
  );

  // 4. Determinism, sampled forward and in reverse.
  const again: IHumanForceExchangeSwing = prepareHumanForceExchangeSwing({
    mass: 70,
    inertia: 10,
    radius: 1,
    angle: 0.2,
    rate: 0.5,
    gravity: 10,
  })!;
  const seconds: number[] = [0, 0.1, 0.2, free!.release];
  const forward: string[] = seconds.map((t: number): string =>
    JSON.stringify(free!.sample(t)),
  );
  const reverse: string[] = [...seconds]
    .reverse()
    .map((t: number): string => JSON.stringify(again.sample(t)))
    .reverse();
  TestValidator.predicate(
    "the same props give the same swing in any reading order",
    again.release === free!.release &&
      JSON.stringify(forward) === JSON.stringify(reverse),
  );

  // 5. A force site's world point on displayed bones.
  const surfaces: IAutoMovieHumanoidSurfaces.ISurfaces = (
    await humanFixture("m-average")
  ).surfaces;
  const abdomen: IAutoMovieHumanoidSurfaces.IFrame = surfaces.regions.abdomen;
  function placed(bone: AutoMovieHumanoidBone): IAutoMovieResolvedBone {
    return {
      bone,
      localRotation: QUARTER,
      worldPosition: { x: 1, y: 2, z: 3 },
      worldRotation: QUARTER,
    };
  }
  const bones: (IAutoMovieResolvedBone | undefined)[] = [];
  bones[AutoMovieEngineBoneIndex.leftLowerArm] = placed("leftLowerArm");
  bones[AutoMovieEngineBoneIndex[abdomen.bone]] = placed(abdomen.bone);
  TestValidator.predicate(
    "a bone's point and a region",
    vclose(
      prepareHumanForceExchangeSite({ surfaces }, {
        type: "bone",
        bone: "leftLowerArm",
        point: { x: 0.1, y: 0, z: 0 },
      })(bones),
      { x: 1, y: 2, z: 2.9 },
      1e-12,
    ) &&
      vclose(
        prepareHumanForceExchangeSite({ surfaces }, {
          type: "region",
          region: "abdomen",
        })(bones),
        {
          x: 1 + abdomen.point.z,
          y: 2 + abdomen.point.y,
          z: 3 - abdomen.point.x,
        },
        1e-12,
      ),
  );
}

/** A quarter turn about +Y: (x, y, z) goes to (z, y, -x). */
const QUARTER: IAutoMovieQuaternion = {
  x: 0,
  y: Math.SQRT1_2,
  z: 0,
  w: Math.SQRT1_2,
};
