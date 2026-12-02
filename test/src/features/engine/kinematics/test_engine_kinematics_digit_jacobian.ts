import {
  AutoMovieEngineJacobian,
  AutoMovieEngineKinematics,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineSkeletonPose,
} from "@automovie/engine";
import type {
  IAutoMovieBone,
  IAutoMovieFitDigitToTarget,
  IAutoMoviePose,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { joint } from "../../internal/joint";
import { vclose } from "../../internal/vclose";

const RAD: number = Math.PI / 180;
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * World point and direction columns agree with independently posed links.
 *
 * Scenarios:
 * 1. Check both columns near a distal limit, in world space away from the
 *    origin. Compare with closed forms and degree-valued central differences.
 * 2. Drive the distal joint at minus half the proximal rate. Check both goal
 *    forms and the zero driven column after mutating the original coupling.
 * 3. Fit an interior point and normal from the flexion bound. Exercise both
 *    clinical rotation orders, both priorities, and an affine frame supplied
 *    through the rig alone or through both the rig and the fit inputs.
 * 4. Reverse the normal with a half turn at a fixed point on the hinge axis
 *    under both point and plane priority, including symmetric limits that
 *    place the range midpoint at the antipodal seed.
 * 5. Give the hinge a point off its axis. With incompatible point and normal
 *    goals, preserve the point under point priority and minimize the combined
 *    plane distance and facing error under plane priority.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the physical columns, limits, coupling, units and clinical frame variants.
 * @evidence contracts/development/testing.md#behavioral-verification Reads both public Jacobian operations and fits a point and normal on a one-joint rig.
 * @evidence contracts/development/testing.md#independent-expectations Planar sines and cosines and central differences give the columns for one- and two-metre links. The product of two rotation matrices gives each order's fit target. A half turn around +Z carries +X to -X and leaves +Z fixed. For the off-axis point the squared plane and facing residual is 3 + cos(angle)^2, with minima at the quarter turns. The 5e-4 chord tolerance exceeds two 0.01-degree resolution steps on a unit lever.
 */
export function test_engine_kinematics_digit_jacobian(): void {
  const a: number = 45;
  const b: number = 89.9998;
  const base: IAutoMovieVector3 = { x: 2, y: -1, z: 0.5 };
  const axis: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const first: number = a * RAD;
  const last: number = (a + b) * RAD;
  const variables: readonly AutoMovieEngineJacobian.IVariable[] = [
    { axis, origin: base },
    {
      axis,
      origin: {
        x: base.x + Math.cos(first),
        y: base.y + Math.sin(first),
        z: base.z,
      },
    },
  ];
  function point(proximal: number, distal: number): IAutoMovieVector3 {
    return {
      x:
        base.x +
        Math.cos(proximal * RAD) +
        2 * Math.cos((proximal + distal) * RAD),
      y:
        base.y +
        Math.sin(proximal * RAD) +
        2 * Math.sin((proximal + distal) * RAD),
      z: base.z,
    };
  }
  function direction(proximal: number, distal: number): IAutoMovieVector3 {
    return {
      x: -Math.sin((proximal + distal) * RAD),
      y: Math.cos((proximal + distal) * RAD),
      z: 0,
    };
  }
  const p: IAutoMovieVector3 = point(a, b);
  const n: IAutoMovieVector3 = direction(a, b);
  const pointColumns: IAutoMovieVector3[] =
    AutoMovieEngineJacobian.preparePoint({})(variables, p);
  const directionColumns: IAutoMovieVector3[] =
    AutoMovieEngineJacobian.prepareDirection({})(variables, n);
  const distalPoint: IAutoMovieVector3 = {
    x: -2 * Math.sin(last) * RAD,
    y: 2 * Math.cos(last) * RAD,
    z: 0,
  };
  const proximalPoint: IAutoMovieVector3 = {
    x: -Math.sin(first) * RAD + distalPoint.x,
    y: Math.cos(first) * RAD + distalPoint.y,
    z: 0,
  };
  const normal: IAutoMovieVector3 = {
    x: -Math.cos(last) * RAD,
    y: -Math.sin(last) * RAD,
    z: 0,
  };
  TestValidator.predicate(
    "point columns are metres per degree about their own origins",
    vclose(pointColumns[0]!, proximalPoint, 1e-12) &&
      vclose(pointColumns[1]!, distalPoint, 1e-12),
  );
  TestValidator.predicate(
    "direction columns are per degree and independent of origin",
    directionColumns.every((column: IAutoMovieVector3): boolean =>
      vclose(column, normal, 1e-12),
    ),
  );
  const coupling: AutoMovieEngineJacobian.ICoupling = {
    driver: 0,
    driven: 1,
    ratio: -0.5,
  };
  const coupledPoint: ReturnType<typeof AutoMovieEngineJacobian.preparePoint> =
    AutoMovieEngineJacobian.preparePoint({ couplings: [coupling] });
  const coupledDirection: ReturnType<
    typeof AutoMovieEngineJacobian.prepareDirection
  > = AutoMovieEngineJacobian.prepareDirection({ couplings: [coupling] });
  coupling.ratio = 3;
  const coupledP: IAutoMovieVector3[] = coupledPoint(variables, p);
  const coupledN: IAutoMovieVector3[] = coupledDirection(variables, n);
  const h: number = 1e-4;
  for (const [label, read, columns, coupled] of [
    ["point", point, pointColumns, coupledP],
    ["direction", direction, directionColumns, coupledN],
  ] as const) {
    const proximal: IAutoMovieVector3 = difference(
      read(a + h, b),
      read(a - h, b),
      h,
    );
    const distal: IAutoMovieVector3 = difference(
      read(a, b + h),
      read(a, b - h),
      h,
    );
    const driver: IAutoMovieVector3 = difference(
      read(a + h, b - h / 2),
      read(a - h, b + h / 2),
      h,
    );
    TestValidator.predicate(
      `${label} columns agree with central differences within 1e-6 per degree`,
      vclose(columns[0]!, proximal, 1e-6) && vclose(columns[1]!, distal, 1e-6),
    );
    TestValidator.predicate(
      `${label} folds the driven derivative once and gives it no column`,
      vclose(coupled[0]!, driver, 1e-6) && vclose(coupled[1]!, ZERO, 1e-12),
    );
  }

  checkClinicalFit();
  checkOpposingNormal(0);
  checkOpposingNormal(-180);
}

/** Check the fit in both clinical rotation orders and signed coordinates. */
function checkClinicalFit(): void {
  const f: number = (12 - 28) * RAD;
  const a: number = 19 * RAD;
  const cf: number = Math.cos(f);
  const sf: number = Math.sin(f);
  const ca: number = Math.cos(a);
  const sa: number = Math.sin(a);
  const name: IAutoMovieBone["bone"] = "leftIndexProximal";
  const frame: IAutoMovieRestFrame = { flexion: { sign: -1, neutral: 12 } };
  for (const explicit of [true, false]) {
    const skeleton: IAutoMovieSkeleton = {
      id: "clinical-digit",
      bones: [
        {
          bone: name,
          parent: null,
          rest: {
            translation: ZERO,
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
          axes: {
            flexion: { x: 0, y: 0, z: 1 },
            abduction: { x: 0, y: 1, z: 0 },
            twist: { x: 1, y: 0, z: 0 },
            ...(explicit ? { rotationOrder: "flexion-abduction-twist" } : {}),
          },
          constraint: {
            flexion: { min: 0, max: 40 },
            abduction: { min: -30, max: 30 },
            twist: null,
          },
        },
      ],
    };
    const restFrames: NonNullable<
      AutoMovieEngineKinematics.IDigitFit["restFrames"]
    > = { [name]: frame };
    const rig: IAutoMovieSkeletonPoseResolution.IRig =
      AutoMovieEngineSkeletonPose.prepareSkeletonPoseResolution(
        skeleton,
        undefined,
        restFrames,
      );
    const pose: IAutoMoviePose = {
      skeleton: skeleton.id,
      root: null,
      joints: [joint(name, { flexion: 40, abduction: 8 })],
    };
    const point: IAutoMovieVector3 = explicit
      ? { x: cf * ca, y: sf * ca, z: -sa }
      : { x: ca * cf, y: sf, z: -sa * cf };
    const normal: IAutoMovieVector3 = explicit
      ? { x: cf * sa, y: sf * sa, z: ca }
      : { x: sa, y: 0, z: ca };
    for (const bound of [true, false]) {
      const fit: ReturnType<
        typeof AutoMovieEngineKinematics.prepareFitDigitToTarget
      > = AutoMovieEngineKinematics.prepareFitDigitToTarget({
        skeleton,
        bones: [name],
        rig,
        ...(bound ? { restFrames } : {}),
        effector: {
          bone: name,
          point: { x: 1, y: 0, z: 0 },
          normal: { x: 0, y: 0, z: 1 },
        },
      });
      for (const plane of [false, true]) {
        const result: IAutoMovieFitDigitToTarget.IResult = fit(
          pose,
          point,
          normal,
          plane,
        );
        const flexion: number | null = result.joints[0]!.flexion;
        TestValidator.predicate(
          `order=${explicit}, mapping supplied=${bound}, plane=${plane}: leaves the bound and reaches point and normal`,
          flexion !== null &&
            flexion > 0 &&
            flexion < 40 &&
            result.residual <= 5e-4 &&
            vclose(result.point, point, 5e-4) &&
            vclose(result.normal, normal, 5e-4),
        );
      }
    }
  }
}

/** Fit a half turn about an axis that also carries the point goal. */
function checkOpposingNormal(minimum: number): void {
  const bone: IAutoMovieBone["bone"] = "leftIndexProximal";
  const point: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const facing: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };
  const skeleton: IAutoMovieSkeleton = {
    id: "opposing-digit-normal",
    bones: [
      {
        bone,
        parent: null,
        rest: {
          translation: ZERO,
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
        axes: {
          flexion: point,
          abduction: { x: 0, y: 1, z: 0 },
          twist: { x: 1, y: 0, z: 0 },
        },
        constraint: {
          flexion: { min: minimum, max: 180 },
          abduction: null,
          twist: null,
        },
      },
    ],
  };
  const fit: ReturnType<
    typeof AutoMovieEngineKinematics.prepareFitDigitToTarget
  > = AutoMovieEngineKinematics.prepareFitDigitToTarget({
    skeleton,
    bones: [bone],
    effector: { bone, point, normal: { x: 1, y: 0, z: 0 } },
  });
  const pose: IAutoMoviePose = {
    skeleton: skeleton.id,
    root: null,
    joints: [joint(bone, { flexion: 0 })],
  };
  for (const plane of [false, true]) {
    const result: IAutoMovieFitDigitToTarget.IResult = fit(
      pose,
      point,
      facing,
      plane,
    );
    const flexion: number | null = result.joints[0]!.flexion;
    TestValidator.predicate(
      `minimum=${minimum}, plane=${plane}: the half turn reaches the directed normal at the fixed point`,
      flexion !== null &&
        flexion >= minimum &&
        flexion <= 180 &&
        vclose(result.normal, facing, 5e-4) &&
        vclose(result.point, point, 1e-12) &&
        result.residual <= 1e-12,
    );
  }

  if (minimum === 0) return;
  const outward: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const offAxis: ReturnType<
    typeof AutoMovieEngineKinematics.prepareFitDigitToTarget
  > = AutoMovieEngineKinematics.prepareFitDigitToTarget({
    skeleton,
    bones: [bone],
    effector: { bone, point: outward, normal: outward },
  });
  const pointFirst: IAutoMovieFitDigitToTarget.IResult = offAxis(
    pose,
    outward,
    facing,
  );
  // On a unit lever the chord is bounded by one joint resolution in radians.
  const pointTolerance: number = AutoMovieEngineRomTolerance * RAD;
  TestValidator.predicate(
    "point priority holds the off-axis point when turning would lose it",
    vclose(pointFirst.point, outward, pointTolerance) &&
      vclose(pointFirst.normal, outward, pointTolerance) &&
      pointFirst.residual <= pointTolerance,
  );

  const planeFirst: IAutoMovieFitDigitToTarget.IResult = offAxis(
    pose,
    outward,
    facing,
    true,
  );
  const flexion: number | null = planeFirst.joints[0]!.flexion;
  const quarterTurn: IAutoMovieVector3 = {
    x: 0,
    y: Math.sign(flexion ?? 0),
    z: 0,
  };
  TestValidator.predicate(
    "plane priority minimizes plane distance and facing together at a quarter turn",
    flexion !== null &&
      flexion >= minimum &&
      flexion <= 180 &&
      vclose(planeFirst.point, quarterTurn, 5e-4) &&
      vclose(planeFirst.normal, quarterTurn, 5e-4) &&
      Math.abs(planeFirst.residual - 1) <= 5e-4,
  );
}

function difference(
  up: IAutoMovieVector3,
  down: IAutoMovieVector3,
  step: number,
): IAutoMovieVector3 {
  return {
    x: (up.x - down.x) / (2 * step),
    y: (up.y - down.y) / (2 * step),
    z: (up.z - down.z) / (2 * step),
  };
}
