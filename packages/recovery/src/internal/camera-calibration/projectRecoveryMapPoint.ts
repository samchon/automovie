import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoveryMapProjection,
} from "../contracts";

import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";
import type { IRecoveryMapPointCoordinates } from "./IRecoveryMapPointCoordinates";
import type { IRecoveryMapProjectionChart } from "./IRecoveryMapProjectionChart";
import { evaluateRecoveryMapProjectionChart } from "./evaluateRecoveryMapProjectionChart";
import { transformRecoveryMapPoint } from "./transformRecoveryMapPoint";

/**
 * Project a world point into calibrated pixels, with both Jacobians.
 *
 * Camera Jacobian columns are a left rotation increment of R alone, in
 * radians, then an additive camera-frame increment of t. Point Jacobian
 * columns are world coordinates.
 *
 * @param pose The camera's rotation and translation.
 * @param point The world point.
 * @param intrinsic The row-major calibration matrix.
 * @param ray Optional output for the normalized coordinates used to
 *   differentiate intrinsics. Read it only after a successful projection.
 * @returns The pixel and both Jacobians, or `null` at nonpositive depth.
 * @throws When camera coordinates, the pixel or a Jacobian overflows.
 */
export function projectRecoveryMapPoint(
  pose: IAutoMovieRecoveryMapPose,
  point: Readonly<AutoMovieVector3Tuple>,
  intrinsic: readonly number[],
  ray?: AutoMovieVector2Tuple,
): IAutoMovieRecoveryMapProjection | null {
  const { rotated, camera: q }: IRecoveryMapPointCoordinates =
    transformRecoveryMapPoint(pose, point);
  const q0: number = q[0]!;
  const q1: number = q[1]!;
  const q2: number = q[2]!;
  // Detects overflow of this operation's own camera transform.
  if (
    Math.abs(q0) === Infinity ||
    Math.abs(q1) === Infinity ||
    Math.abs(q2) === Infinity
  )
    throw new RecoverySolverRefusal("nonfinite", "camera-map: nonrepresentable camera coordinates");
  if (
    q0 > -Infinity &&
    q0 < Infinity &&
    q1 > -Infinity &&
    q1 < Infinity &&
    q2 > 0
  ) {
    // Finite camera coordinates in front of the camera.
  } else return null;
  const { pixel, gradient }: IRecoveryMapProjectionChart =
    evaluateRecoveryMapProjectionChart(q, intrinsic, ray);
  if (Math.abs(pixel[0]) === Infinity || Math.abs(pixel[1]) === Infinity)
    throw new RecoverySolverRefusal("nonfinite", "camera-map: nonrepresentable projection derivative");
  if (
    pixel[0] > -Infinity &&
    pixel[0] < Infinity &&
    pixel[1] > -Infinity &&
    pixel[1] < Infinity
  ) {
    // Representable projected pixel.
  } else return null;
  const rx: number = rotated[0]!;
  const ry: number = rotated[1]!;
  const rz: number = rotated[2]!;
  const rot = pose.rotation;
  const rot0: number = rot[0]!;
  const rot1: number = rot[1]!;
  const rot2: number = rot[2]!;
  const rot3: number = rot[3]!;
  const rot4: number = rot[4]!;
  const rot5: number = rot[5]!;
  const rot6: number = rot[6]!;
  const rot7: number = rot[7]!;
  const rot8: number = rot[8]!;
  const cameraJacobian: number[][] = new Array<number[]>(gradient.length);
  const pointJacobian: number[][] = new Array<number[]>(gradient.length);
  for (let rIdx: number = 0; rIdx < gradient.length; rIdx++) {
    const row = gradient[rIdx]!;
    const g0: number = row[0]!;
    const g1: number = row[1]!;
    const g2: number = row[2]!;
    const c0: number = -(g1 * rz - g2 * ry);
    const c1: number = -(-g0 * rz + g2 * rx);
    const c2: number = -(g0 * ry - g1 * rx);
    const w0: number = g0 * rot0 + g1 * rot3 + g2 * rot6;
    const w1: number = g0 * rot1 + g1 * rot4 + g2 * rot7;
    const w2: number = g0 * rot2 + g1 * rot5 + g2 * rot8;
    // Detects overflow of this operation's own projection derivative.
    if (
      Math.abs(c0) === Infinity ||
      Math.abs(c1) === Infinity ||
      Math.abs(c2) === Infinity ||
      Math.abs(g0) === Infinity ||
      Math.abs(g1) === Infinity ||
      Math.abs(g2) === Infinity ||
      Math.abs(w0) === Infinity ||
      Math.abs(w1) === Infinity ||
      Math.abs(w2) === Infinity
    )
      throw new RecoverySolverRefusal("nonfinite", "camera-map: nonrepresentable projection derivative");
    if (
      c0 > -Infinity && c0 < Infinity &&
      c1 > -Infinity && c1 < Infinity &&
      c2 > -Infinity && c2 < Infinity &&
      g0 > -Infinity && g0 < Infinity &&
      g1 > -Infinity && g1 < Infinity &&
      g2 > -Infinity && g2 < Infinity &&
      w0 > -Infinity && w0 < Infinity &&
      w1 > -Infinity && w1 < Infinity &&
      w2 > -Infinity && w2 < Infinity
    ) {
      cameraJacobian[rIdx] = [c0, c1, c2, g0, g1, g2];
      pointJacobian[rIdx] = [w0, w1, w2];
    } else return null;
  }
  return { pixel, depth: q2, cameraJacobian, pointJacobian };
}
