import { AutoMovieGeometryMatrix3 } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoveryMapProjection,
} from "@automovie/interface";

import type { IRecoveryMapPointCoordinates } from "./IRecoveryMapPointCoordinates";
import type { IRecoveryMapProjectionChart } from "./IRecoveryMapProjectionChart";
import { evaluateRecoveryMapProjectionChart } from "./evaluateRecoveryMapProjectionChart";
import { isRecoveryCameraArithmeticOverflow } from "./isRecoveryCameraArithmeticOverflow";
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
  if (q.some(isRecoveryCameraArithmeticOverflow))
    throw new Error("camera-map: nonrepresentable camera coordinates");
  if (q[2]! <= 0) return null;
  const { pixel, gradient }: IRecoveryMapProjectionChart =
    evaluateRecoveryMapProjectionChart(q, intrinsic, ray);
  const skew: number[] = AutoMovieGeometryMatrix3.skew(rotated);
  const cameraJacobian: number[][] = [],
    pointJacobian: number[][] = [];
  for (const row of gradient) {
    const camera: number[] = new Array<number>(6),
      world: number[] = new Array<number>(3);
    for (let column: number = 0; column < 3; column++) {
      let cameraValue: number = 0,
        pointValue: number = 0;
      for (let at: number = 0; at < 3; at++) {
        cameraValue += row[at]! * skew[3 * at + column]!;
        pointValue += row[at]! * pose.rotation[3 * at + column]!;
      }
      camera[column] = -cameraValue;
      camera[3 + column] = row[column]!;
      world[column] = pointValue;
    }
    cameraJacobian.push(camera);
    pointJacobian.push(world);
  }
  if (
    pixel.some(isRecoveryCameraArithmeticOverflow) ||
    cameraJacobian.some((row: number[]): boolean => row.some(isRecoveryCameraArithmeticOverflow)) ||
    pointJacobian.some((row: number[]): boolean => row.some(isRecoveryCameraArithmeticOverflow))
  )
    throw new Error("camera-map: nonrepresentable projection derivative");
  return { pixel, depth: q[2]!, cameraJacobian, pointJacobian };
}
