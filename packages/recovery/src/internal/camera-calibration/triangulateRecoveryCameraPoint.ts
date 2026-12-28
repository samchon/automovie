import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMatrix3,
} from "@automovie/geometry";
import type {
  IAutoMovieSingularDecomposition,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraPointTriangulation,
} from "../contracts";

import { decomposeRecoveryMatrix } from "../least-squares/decomposeRecoveryMatrix";
import { readRecoverySolverRefusal } from "../operation-results/readRecoverySolverRefusal";

/**
 * Triangulate a calibrated observation pair in the first camera's
 * unit-baseline gauge. Return coordinates, depths, parallax in radians and
 * pixel reprojection error for a representable point. Finite points behind a
 * camera remain marked nonpositive. Unresolved rays, rank, homogeneous weight
 * or measured error return null.
 */
export function triangulateRecoveryCameraPoint(
  firstPoint: readonly [number, number],
  secondPoint: readonly [number, number],
  first: IAutoMovieRecoveryCameraChartCreation.IResult,
  second: IAutoMovieRecoveryCameraChartCreation.IResult,
  pose: IAutoMovieRecoveryCameraPointTriangulation.IPose,
  minimumDesignRatio: number,
  maxSweeps: number,
): IAutoMovieRecoveryCameraPointTriangulation.IResult {
  const ray1: [number, number, number] = AutoMovieGeometryMatrix3.apply(
    first.inverse,
    [...firstPoint, 1],
  );
  const ray2: [number, number, number] = AutoMovieGeometryMatrix3.apply(
    second.inverse,
    [...secondPoint, 1],
  );
  const r: readonly number[] = pose.rotation;
  const t: readonly number[] = pose.translation;

  // Parallel rays do not determine depth. Read the angle before the DLT, whose
  // rounded null vector can give a point at infinity a tiny nonzero weight.
  const parallaxRadians: number | null = measureParallax(ray1, ray2, r);
  if (parallaxRadians === null) return null;

  const rows: number[][] = [
    [-1, 0, ray1[0], 0],
    [0, -1, ray1[1], 0],
    [
      ray2[0] * r[6]! - r[0]!,
      ray2[0] * r[7]! - r[1]!,
      ray2[0] * r[8]! - r[2]!,
      ray2[0] * t[2]! - t[0]!,
    ],
    [
      ray2[1] * r[6]! - r[3]!,
      ray2[1] * r[7]! - r[4]!,
      ray2[1] * r[8]! - r[5]!,
      ray2[1] * t[2]! - t[1]!,
    ],
  ];
  const factors: IAutoMovieSingularDecomposition =
    decomposeRecoveryMatrix(rows, maxSweeps);
  const ratio: number = factors.singularValues[2]! / factors.singularValues[0]!;
  if (factors.singularValues[0] === 0 || ratio < minimumDesignRatio)
    return null;
  const homogeneous: number[] = factors.rightColumns[3]!;
  if (homogeneous[3] === 0) return null;
  const px: number = homogeneous[0]! / homogeneous[3]!;
  const py: number = homogeneous[1]! / homogeneous[3]!;
  const pz: number = homogeneous[2]! / homogeneous[3]!;
  // A near-zero homogeneous weight overflows the point it divides. Test it
  // before the rotation, whose Engine action refuses an infinite product.
  if (
    Math.abs(px) === Infinity ||
    Math.abs(py) === Infinity ||
    Math.abs(pz) === Infinity ||
    pz === 0
  )
    return null;
  const point: [number, number, number] = [px, py, pz];
  const s0: number = r[0]! * px + r[1]! * py + r[2]! * pz + t[0]!;
  const s1: number = r[3]! * px + r[4]! * py + r[5]! * pz + t[1]!;
  const s2: number = r[6]! * px + r[7]! * py + r[8]! * pz + t[2]!;
  if (
    Math.abs(s0) === Infinity ||
    Math.abs(s1) === Infinity ||
    Math.abs(s2) === Infinity ||
    s2 === 0
  )
    return null;
  const projection1: [number, number, number] | null = projectCalibratedPoint(
    first.matrix,
    [px / pz, py / pz, 1],
  );
  const projection2: [number, number, number] | null = projectCalibratedPoint(
    second.matrix,
    [s0 / s2, s1 / s2, 1],
  );
  if (projection1 === null || projection2 === null) return null;
  const firstReprojectionPx: number = AutoMovieGeometryMath.hypot(
    projection1[0] - firstPoint[0],
    projection1[1] - firstPoint[1],
  );
  const secondReprojectionPx: number = AutoMovieGeometryMath.hypot(
    projection2[0] - secondPoint[0],
    projection2[1] - secondPoint[1],
  );
  // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
  if (firstReprojectionPx === Infinity || secondReprojectionPx === Infinity)
    return null;
  return {
    point,
    firstDepth: pz,
    secondDepth: s2,
    positiveDepth: pz > 0 && s2 > 0,
    parallaxRadians,
    firstReprojectionPx,
    secondReprojectionPx,
  };
}

/**
 * Resolution of the sine between normalized camera rays. Each component is
 * bounded by one. Allow 16 binary64 rounding units for rotation, normalization
 * and the difference of the two products in each cross-product component.
 */
const PARALLEL_RAY_RESOLUTION: number = 16 * Number.EPSILON;

/** Finite calibration can overflow the forward action, which leaves no image evidence. */
function projectCalibratedPoint(
  matrix: readonly number[],
  vector: readonly number[],
): [number, number, number] | null {
  try {
    return AutoMovieGeometryMatrix3.apply(matrix, vector);
  } catch (error: unknown) {
    if (readRecoverySolverRefusal(error) === null) throw error;
    return null;
  }
}

/**
 * Measure the resolved angle between calibrated free rays in the first frame.
 */
function measureParallax(
  first: readonly [number, number, number],
  second: readonly [number, number, number],
  rotation: readonly number[],
): number | null {
  // A free ray rotates into the first frame without a camera-centre shift.
  const bx: number =
    rotation[0]! * second[0] +
      rotation[3]! * second[1] +
      rotation[6]! * second[2];
  const by: number =
    rotation[1]! * second[0] +
      rotation[4]! * second[1] +
      rotation[7]! * second[2];
  const bz: number =
    rotation[2]! * second[0] +
      rotation[5]! * second[1] +
      rotation[8]! * second[2];
  const norm1: number = AutoMovieGeometryMath.hypot(
    first[0],
    first[1],
    first[2],
  );
  const norm2: number = AutoMovieGeometryMath.hypot(bx, by, bz);
  // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
  if (norm1 <= 0 || norm2 <= 0 || norm1 === Infinity || norm2 === Infinity)
    return null;
  const u1x: number = first[0] / norm1;
  const u1y: number = first[1] / norm1;
  const u1z: number = first[2] / norm1;
  const u2x: number = bx / norm2;
  const u2y: number = by / norm2;
  const u2z: number = bz / norm2;
  const cx: number = u1y * u2z - u1z * u2y;
  const cy: number = u1z * u2x - u1x * u2z;
  const cz: number = u1x * u2y - u1y * u2x;
  const sine: number = AutoMovieGeometryMath.hypot(cx, cy, cz);
  if (sine <= PARALLEL_RAY_RESOLUTION) return null;
  return AutoMovieGeometryMath.atan2(sine, u1x * u2x + u1y * u2y + u1z * u2z);
}
