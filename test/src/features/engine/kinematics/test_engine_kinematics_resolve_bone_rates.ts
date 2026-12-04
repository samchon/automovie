import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  type AutoMovieEngineKinematicsTypes,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonTopology,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { vclose } from "../../internal/vclose";

/**
 * Differentiate one three-link rig through native forward kinematics.
 * Differentiating planar circles and translations gives the expected rates.
 *
 * Scenarios:
 *
 * 1. A quarter-turned, translated root gives v=(3-2d,-4,1) at distances d=2,5,10
 *    metres. Removing its spin leaves the common translation rate; explicit
 *    zero declarations give the constant consumer's zero bone rates.
 * 2. A 60-degree Z hinge at the middle origin leaves that pivot fixed and moves
 *    the five-metre distal offset at (-15 sin(theta),15 cos(theta),0).
 * 3. A fixed Z quarter-turn maps a middle bone's body-frame X rate to world Y.
 * 4. Missing rate, missing ancestor and unknown topology decline the analytical
 *    path; empty and ancestor-complete root demand remain valid.
 * 5. Output edits affect neither the declarations nor a subsequent rate query.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers analytical bone rates in world and body frames, declined or empty demand and output ownership.
 * @evidence contracts/development/testing.md#behavioral-verification Calls prepareResolveAutoMovieBoneRates on an explicit three-link rig and declared root or joint derivatives, with forward positions read through native FK.
 * @evidence contracts/development/testing.md#independent-expectations Differentiating planar offsets gives the common translation plus the distance-dependent spin term. The fixed Z90 basis maps a body X rate to world Y. A missing declaration or ancestor leaves an unknown derivative.
 */
export function test_engine_kinematics_resolve_bone_rates(): void {
  const skeleton: IAutoMovieSkeleton = rig();
  const topology: IAutoMovieSkeletonTopology =
    AutoMovieEngineKinematics.indexSkeletonTopology(skeleton);
  const pose: IAutoMoviePose = {
    skeleton: skeleton.id,
    root: null,
    joints: [],
  };
  const resolve = AutoMovieEngineKinematics.prepareResolvePose(
    skeleton,
    undefined,
    undefined,
    topology,
  );
  const read =
    AutoMovieEngineKinematics.prepareResolveAutoMovieBoneRates(topology);
  const rest: Bones = indexed(resolve(pose));
  const local: LocalRates = declared(rest);
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const still: AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsRootRate =
    {
      position: zero,
      linear: zero,
      angular: zero,
    };
  const precision: number = 64 * Number.EPSILON * 32;
  const root: AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsRootRate =
    {
      position: { x: 11, y: -7, z: 2 },
      linear: { x: 3, y: -4, z: 1 },
      angular: { x: 0, y: 0, z: 2 },
    };

  // Differentiating (11,-7,2)+Rz(theta)*(d,0,0) at theta=pi/2
  // gives (-2d,0,0), before the independent root translation rate.
  const turned: Bones = indexed(
    resolve({
      ...pose,
      root: {
        translation: root.position,
        rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
        scale: { x: 2, y: 3, z: 4 },
      },
    }),
  );
  const rigid: Rates = available(read(turned, local, root));
  const translated: Rates = available(
    read(turned, local, {
      ...root,
      angular: zero,
    }),
  );
  const constant: Rates = available(read(rest, local, still));
  const distances: readonly [AutoMovieHumanoidBone, number][] = [
    ["hips", 2],
    ["spine", 5],
    ["chest", 10],
  ];
  for (const [name, distance] of distances) {
    TestValidator.predicate(
      `${name}: native quarter-turned unscaled origin`,
      vclose(
        turned[AutoMovieEngineBoneIndex[name]]!.worldPosition,
        { x: 11, y: -7 + distance, z: 2 },
        precision,
      ),
    );
    TestValidator.predicate(
      `${name}: simultaneous root spin and translation`,
      vclose(
        rigid[AutoMovieEngineBoneIndex[name]]!.linear,
        { x: 3 - 2 * distance, y: -4, z: 1 },
        precision,
      ) &&
        vclose(
          rigid[AutoMovieEngineBoneIndex[name]]!.angular,
          { x: 0, y: 0, z: 2 },
          precision,
        ),
    );
    TestValidator.predicate(
      `${name}: pure root translation`,
      vclose(
        translated[AutoMovieEngineBoneIndex[name]]!.linear,
        { x: 3, y: -4, z: 1 },
        precision,
      ) &&
        vclose(
          translated[AutoMovieEngineBoneIndex[name]]!.angular,
          zero,
          precision,
        ),
    );
    TestValidator.predicate(
      `${name}: the native constant consumer's explicit zero rates`,
      vclose(constant[AutoMovieEngineBoneIndex[name]]!.linear, zero, 0) &&
        vclose(constant[AutoMovieEngineBoneIndex[name]]!.angular, zero, 0),
    );
  }

  // The middle joint turns about its own fixed origin. Its distal origin
  // follows (5+5*cos(theta),5*sin(theta),0), whose derivative is independent.
  const hinge: Bones = indexed(
    resolve({
      ...pose,
      joints: [{ bone: "spine", flexion: null, abduction: 60, twist: null }],
    }),
  );
  const hingeLocal: LocalRates = declared(hinge);
  hingeLocal[AutoMovieEngineBoneIndex.spine] = { x: 0, y: 0, z: 3 };
  const moving: Rates = available(read(hinge, hingeLocal, still));
  const theta: number = Math.PI / 3;
  TestValidator.predicate(
    "hinge pivot has zero origin velocity and the declared spin",
    vclose(moving[AutoMovieEngineBoneIndex.spine]!.linear, zero, precision) &&
      vclose(
        moving[AutoMovieEngineBoneIndex.spine]!.angular,
        { x: 0, y: 0, z: 3 },
        precision,
      ),
  );
  TestValidator.predicate(
    "hinge distal offset follows the independent circular derivative",
    vclose(
      moving[AutoMovieEngineBoneIndex.chest]!.linear,
      { x: -15 * Math.sin(theta), y: 15 * Math.cos(theta), z: 0 },
      precision,
    ) &&
      vclose(
        moving[AutoMovieEngineBoneIndex.chest]!.angular,
        { x: 0, y: 0, z: 3 },
        precision,
      ),
  );
  TestValidator.predicate(
    "the hinge does not turn its ancestor",
    vclose(moving[AutoMovieEngineBoneIndex.hips]!.linear, zero, precision) &&
      vclose(moving[AutoMovieEngineBoneIndex.hips]!.angular, zero, precision),
  );

  const quarter: IAutoMovieSkeleton = rig({
    x: 0,
    y: 0,
    z: Math.SQRT1_2,
    w: Math.SQRT1_2,
  });
  const quarterTopology: IAutoMovieSkeletonTopology =
    AutoMovieEngineKinematics.indexSkeletonTopology(quarter);
  const quarterBones: Bones = indexed(
    AutoMovieEngineKinematics.prepareResolvePose(
      quarter,
      undefined,
      undefined,
      quarterTopology,
    )(pose),
  );
  const bodyLocal: LocalRates = declared(quarterBones);
  bodyLocal[AutoMovieEngineBoneIndex.spine] = { x: 4, y: 0, z: 0 };
  const body: Rates = available(
    AutoMovieEngineKinematics.prepareResolveAutoMovieBoneRates(quarterTopology)(
      quarterBones,
      bodyLocal,
      still,
    ),
  );
  TestValidator.predicate(
    "rest Z90 maps local BODY X to common-frame Y",
    vclose(
      body[AutoMovieEngineBoneIndex.spine]!.angular,
      { x: 0, y: 4, z: 0 },
      precision,
    ) &&
      vclose(
        body[AutoMovieEngineBoneIndex.chest]!.angular,
        { x: 0, y: 4, z: 0 },
        precision,
      ) &&
      vclose(body[AutoMovieEngineBoneIndex.spine]!.linear, zero, precision),
  );

  const missingRate: LocalRates = [];
  missingRate.length = local.length;
  local.forEach((rate, index) => {
    if (index !== AutoMovieEngineBoneIndex.spine) missingRate[index] = rate;
  });
  const missingAncestor: Bones = [];
  missingAncestor.length = rest.length;
  rest.forEach((bone, index) => {
    if (index !== AutoMovieEngineBoneIndex.hips) missingAncestor[index] = bone;
  });
  const shorter: IAutoMovieSkeleton = {
    ...skeleton,
    bones: skeleton.bones.slice(0, 2),
  };
  TestValidator.predicate(
    "an absent declared rate is unknown, not zero",
    read(rest, missingRate, still) === undefined,
  );
  TestValidator.predicate(
    "a missing ancestor cannot provide a parent rate",
    read(missingAncestor, local, still) === undefined,
  );
  TestValidator.predicate(
    "a bone absent from this topology has no propagated rate",
    AutoMovieEngineKinematics.prepareResolveAutoMovieBoneRates(
      AutoMovieEngineKinematics.indexSkeletonTopology(shorter),
    )(rest, local, still) === undefined,
  );

  const empty: Rates = available(read([], [], still));
  const rootOnly: Bones = [];
  rootOnly[AutoMovieEngineBoneIndex.hips] = rest[AutoMovieEngineBoneIndex.hips];
  const one: Rates = available(read(rootOnly, declared(rootOnly), still));
  TestValidator.predicate(
    "empty demand and an ancestor-complete single root are valid",
    empty.length === 0 &&
      one.filter((rate) => rate !== undefined).length === 1 &&
      vclose(one[AutoMovieEngineBoneIndex.hips]!.linear, zero, precision),
  );

  rigid[AutoMovieEngineBoneIndex.chest]!.linear.x = 999;
  rigid[AutoMovieEngineBoneIndex.spine]!.angular.z = 999;
  const again: Rates = available(read(turned, local, root));
  TestValidator.predicate(
    "mutated outputs cannot change inputs or later reads",
    vclose(local[AutoMovieEngineBoneIndex.spine]!, zero, precision) &&
      vclose(
        again[AutoMovieEngineBoneIndex.chest]!.linear,
        { x: -17, y: -4, z: 1 },
        precision,
      ) &&
      vclose(
        again[AutoMovieEngineBoneIndex.spine]!.angular,
        { x: 0, y: 0, z: 2 },
        precision,
      ),
  );
}

/**
 * Actual native FK records, with no alternate forward-kinematics
 * implementation.
 */
type Bones = (IAutoMovieResolvedBone | undefined)[];

/** Explicit moving-bone angular declarations, radians per second. */
type LocalRates = (IAutoMovieVector3 | undefined)[];

/** Common-frame origin linear and angular rates returned by the product. */
type Rates = (
  | AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsBoneRate
  | undefined
)[];

/**
 * Make one three-link kinematics fixture; authored scale is ignored by native
 * FK.
 */
function rig(
  middle: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 },
): IAutoMovieSkeleton {
  const entries: readonly [
    AutoMovieHumanoidBone,
    AutoMovieHumanoidBone | null,
    number,
  ][] = [
    ["hips", null, 2],
    ["spine", "hips", 3],
    ["chest", "spine", 5],
  ];
  return {
    id: "analytic-rigid-chain",
    bones: entries.map(
      ([bone, parent, x]: [
        AutoMovieHumanoidBone,
        AutoMovieHumanoidBone | null,
        number,
      ]): IAutoMovieBone => ({
        bone,
        parent,
        rest: {
          translation: { x, y: 0, z: 0 },
          rotation:
            bone === "spine" ? { ...middle } : { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 2, y: 3, z: 4 },
        },
        constraint: null,
      }),
    ),
  };
}

/**
 * Obtain every parent-first frame from the product; this adapter only indexes
 * outputs.
 */
function indexed(resolved: readonly IAutoMovieResolvedBone[]): Bones {
  const bones: Bones = [];
  for (const bone of resolved)
    bones[AutoMovieEngineBoneIndex[bone.bone]] = bone;
  return bones;
}

/**
 * Every fixed joint receives an explicit body-frame zero; absence remains
 * distinguishable.
 */
function declared(bones: IAutoMovieResolvedBones): LocalRates {
  return bones.map((bone) =>
    bone === undefined ? undefined : { x: 0, y: 0, z: 0 },
  );
}

/**
 * Fail at the analytical boundary rather than dereference an unavailable result
 * later.
 */
function available(rates: Rates | undefined): Rates {
  TestValidator.predicate(
    "declared native FK rates are available",
    rates !== undefined,
  );
  if (rates === undefined) throw new Error("Expected complete native FK rates");
  return rates;
}
