import {
  AutoMovieEngineMotionGroundFit,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionGround,
  IAutoMovieMotionGroundFit,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * `AutoMovieEngineMotionGroundFit.plane` fits the least-squares height plane
 * through support points, and `fit` places a body on it over its support
 * points.
 *
 * Scenarios:
 *
 * 1. Four points on `y = 0.3 + 0.1 x − 0.2 z` give that plane exactly, through
 *    their centroid, with the upward unit normal.
 * 2. A square of points with one corner raised by `e` gives the least-squares
 *    plane `e/4 + e/4 x + e/4 z`, worked by hand from the normal equations.
 * 3. Collinear points keep only the slope along their line, here a diagonal rise
 *    of 0.2 per √2 m; points at one plan position give a level plane at their
 *    mean height; no points are refused.
 * 4. A car's four tyre patches placed on a planar slope at a 30° heading land with
 *    zero residuals, its up on the plane's normal and its forward's plan
 *    heading unchanged; a 5 cm step under one patch gives residuals equal to
 *    the ground minus each placed patch, `+e/4` at that patch and its diagonal
 *    partner and `−e/4` at the other two.
 * 5. A mirrored body, ground and heading give the mirrored placement; a translated
 *    ground and placement give the translated placement; repeated fits agree
 *    bitwise.
 * 6. A supplied surface normal gives its contact frame directly, with the heading
 *    of its forward direction unchanged.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the exact plane, the least-squares case, the collinear and single-position degeneracies, the placed car on a slope with a bump, and the mirror, translation and determinism properties.
 * @evidence contracts/development/testing.md#behavioral-verification Calls `plane`, `fit` and `orientation` directly on literal points, tyre patches, a closed-form ground and a surface normal.
 * @evidence contracts/development/testing.md#independent-expectations Expected planes are the literal generating plane or the hand-solved normal equations of a symmetric square; residuals are recomputed from the placed transform and the ground in the test.
 */
export function test_engine_motion_ground_fit(): void {
  // 1. An exact plane.
  const exact: IAutoMovieMotionGroundFit.IPlane = fitted(
    AutoMovieEngineMotionGroundFit.plane(
      [
        [0, 0],
        [2, 0],
        [0, 3],
        [2.5, 1.5],
      ].map(
        ([x, z]: number[]): IAutoMovieVector3 => ({
          x: x!,
          y: 0.3 + 0.1 * x! - 0.2 * z!,
          z: z!,
        }),
      ),
    ),
  );
  const n: number = Math.hypot(0.1, 1, 0.2);
  TestValidator.predicate(
    "an exact plane through four points",
    nclose(exact.slope.x, 0.1, 1e-12) &&
      nclose(exact.slope.z, -0.2, 1e-12) &&
      vclose(
        exact.point,
        { x: 1.125, y: 0.3 + 0.1125 - 0.225, z: 1.125 },
        1e-12,
      ) &&
      vclose(exact.normal, { x: -0.1 / n, y: 1 / n, z: 0.2 / n }, 1e-12),
  );

  // 2. Least squares over a square with one raised corner.
  const e: number = 0.04;
  const square: IAutoMovieMotionGroundFit.IPlane = fitted(
    AutoMovieEngineMotionGroundFit.plane([
      { x: -1, y: 0, z: -1 },
      { x: 1, y: 0, z: -1 },
      { x: -1, y: 0, z: 1 },
      { x: 1, y: e, z: 1 },
    ]),
  );
  TestValidator.predicate(
    "least-squares plane over a raised corner",
    nclose(square.point.y, e / 4, 1e-15) &&
      nclose(square.slope.x, e / 4, 1e-15) &&
      nclose(square.slope.z, e / 4, 1e-15),
  );

  // 3. Degenerate supports.
  const diagonal: IAutoMovieMotionGroundFit.IPlane = fitted(
    AutoMovieEngineMotionGroundFit.plane([
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0.2, z: 1 },
      { x: 2, y: 0.4, z: 2 },
    ]),
  );
  TestValidator.predicate(
    "collinear supports keep the slope along their line",
    nclose(diagonal.slope.x, 0.1, 1e-12) &&
      nclose(diagonal.slope.z, 0.1, 1e-12),
  );
  const single: IAutoMovieMotionGroundFit.IPlane = fitted(
    AutoMovieEngineMotionGroundFit.plane([
      { x: 1, y: 0.2, z: 1 },
      { x: 1, y: 0.4, z: 1 },
    ]),
  );
  TestValidator.predicate(
    "one plan position gives a level plane at the mean height",
    single.slope.x === 0 &&
      single.slope.z === 0 &&
      nclose(single.point.y, 0.3, 1e-15),
  );
  TestValidator.predicate(
    "no support point is refused",
    AutoMovieEngineMotionGroundFit.plane([]).success === false &&
      AutoMovieEngineMotionGroundFit.fit({
        contacts: [],
        placement: placement(0, 0, 0),
      }).success === false,
  );

  // 4. A car on a slope, then over a bump.
  const patches: IAutoMovieVector3[] = [
    { x: 0.8, y: 0, z: 1.35 },
    { x: -0.8, y: 0, z: 1.35 },
    { x: 0.8, y: 0, z: -1.35 },
    { x: -0.8, y: 0, z: -1.35 },
  ];
  const slope: IAutoMovieMotionGround = {
    height: (x: number, z: number): number => 0.2 + 0.1 * x - 0.05 * z,
  };
  const heading: number = 30;
  const car: IAutoMovieMotionGroundFit.IFit = fitted(
    AutoMovieEngineMotionGroundFit.fit({
      contacts: patches,
      placement: placement(2, 3, heading),
      ground: slope,
    }),
  );
  const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    car.placement.rotation,
    { x: 0, y: 1, z: 0 },
  );
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    car.placement.rotation,
    { x: 0, y: 0, z: 1 },
  );
  const m: number = Math.hypot(0.1, 1, 0.05);
  TestValidator.predicate(
    "a car on a planar slope",
    car.residuals.every((r: number): boolean => nclose(r, 0, 1e-12)) &&
      vclose(up, { x: -0.1 / m, y: 1 / m, z: 0.05 / m }, 1e-12) &&
      nclose(
        (Math.atan2(forward.x, forward.z) * 180) / Math.PI,
        heading,
        1e-10,
      ) &&
      nclose(car.placement.translation.x, 2, 1e-12) &&
      nclose(car.placement.translation.z, 3, 1e-12),
  );
  const surface: IAutoMovieQuaternion =
    AutoMovieEngineMotionGroundFit.orientation(heading, {
      x: -2,
      y: 20,
      z: 1,
    });
  const surfaceUp: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    surface,
    { x: 0, y: 1, z: 0 },
  );
  const surfaceForward: IAutoMovieVector3 =
    AutoMovieEngineQuaternion.rotateVector(surface, { x: 0, y: 0, z: 1 });
  TestValidator.predicate(
    "one contact keeps its heading on the supplied surface normal",
    vclose(surfaceUp, { x: -0.1 / m, y: 1 / m, z: 0.05 / m }, 1e-12) &&
      nclose(
        (Math.atan2(surfaceForward.x, surfaceForward.z) * 180) / Math.PI,
        heading,
        1e-10,
      ),
  );
  const bump: IAutoMovieMotionGround = {
    height: (x: number, z: number): number =>
      slope.height(x, z) + (x > 2.5 && z > 3.5 ? 0.05 : 0),
  };
  const bumped: IAutoMovieMotionGroundFit.IFit = fitted(
    AutoMovieEngineMotionGroundFit.fit({
      contacts: patches,
      placement: placement(2, 3, heading),
      ground: bump,
    }),
  );
  const residuals: number[] = patches.map(
    (patch: IAutoMovieVector3): number => {
      const placed: IAutoMovieVector3 = point(bumped.placement, patch);
      return bump.height(placed.x, placed.z) - placed.y;
    },
  );
  // Over a rectangle's corners the least-squares residual of one raised corner
  // is its projection off span{1, x, z}: e/4 times the sign of x z, read at the
  // level plan positions. Tilting by about 0.11 rad moves each patch about
  // 1 cm horizontally, across a fitted-minus-true slope below 0.02, so the
  // placed residuals keep that pattern within 5e-4 m.
  TestValidator.predicate(
    "a bump under one patch",
    bumped.residuals.every(
      (r: number, i: number): boolean =>
        nclose(r, residuals[i]!, 1e-12) &&
        nclose(r, (0.05 / 4) * Math.sign(patches[i]!.x * patches[i]!.z), 5e-4),
    ),
  );

  // 5. Mirror, translation and determinism.
  const mirrored: IAutoMovieMotionGroundFit.IFit = fitted(
    AutoMovieEngineMotionGroundFit.fit({
      contacts: patches.map(
        (p: IAutoMovieVector3): IAutoMovieVector3 => ({ ...p, x: -p.x }),
      ),
      placement: placement(-2, 3, -heading),
      ground: { height: (x: number, z: number): number => slope.height(-x, z) },
    }),
  );
  TestValidator.predicate(
    "a mirrored car",
    vclose(
      mirrored.placement.translation,
      {
        x: -car.placement.translation.x,
        y: car.placement.translation.y,
        z: car.placement.translation.z,
      },
      1e-12,
    ) && mirrored.residuals.every((r: number): boolean => nclose(r, 0, 1e-12)),
  );
  const moved: IAutoMovieMotionGroundFit.IFit = fitted(
    AutoMovieEngineMotionGroundFit.fit({
      contacts: patches,
      placement: placement(7, -1, heading),
      ground: {
        height: (x: number, z: number): number =>
          slope.height(x - 5, z + 4) + 1,
      },
    }),
  );
  TestValidator.predicate(
    "a translated car",
    vclose(
      moved.placement.translation,
      {
        x: car.placement.translation.x + 5,
        y: car.placement.translation.y + 1,
        z: car.placement.translation.z - 4,
      },
      1e-12,
    ),
  );
  TestValidator.predicate(
    "repeated fits agree bitwise",
    JSON.stringify(
      AutoMovieEngineMotionGroundFit.fit({
        contacts: patches,
        placement: placement(2, 3, heading),
        ground: bump,
      }),
    ) === JSON.stringify({ success: true, value: bumped }),
  );
}

/*
 * A level placement at a plan position, its height arbitrary, turned by a
 * heading in degrees.
 */
function placement(x: number, z: number, heading: number): IAutoMovieTransform {
  return {
    translation: { x, y: 7, z },
    rotation: AutoMovieEngineQuaternion.fromAxisAngle(
      { x: 0, y: 1, z: 0 },
      heading,
    ),
    scale: { x: 1, y: 1, z: 1 },
  };
}

/*
 * A unit-scale transform applied to a point.
 */
function point(
  frame: IAutoMovieTransform,
  local: IAutoMovieVector3,
): IAutoMovieVector3 {
  const turned: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    frame.rotation,
    local,
  );
  return {
    x: turned.x + frame.translation.x,
    y: turned.y + frame.translation.y,
    z: turned.z + frame.translation.z,
  };
}

/*
 * The value of a successful fit.
 */
function fitted<Value>(
  result:
    | IAutoMovieMotionGroundFit.ISuccess<Value>
    | IAutoMovieMotionGroundFit.IFailure,
): Value {
  if (result.success === false) throw new Error(result.reason);
  return result.value;
}
