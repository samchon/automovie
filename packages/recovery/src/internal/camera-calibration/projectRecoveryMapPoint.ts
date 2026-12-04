import { AutoMovieEngineMatrix3 } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoveryMapProjection,
} from "@automovie/interface";
import { evaluateRecoveryMapProjectionChart } from "./evaluateRecoveryMapProjectionChart";
import { transformRecoveryMapPoint } from "./transformRecoveryMapPoint";
import { isRecoveryCameraArithmeticOverflow } from "./isRecoveryCameraArithmeticOverflow";
import type { IRecoveryMapProjectionChart } from "./evaluateRecoveryMapProjectionChart";
import type { IRecoveryMapPointCoordinates } from "./transformRecoveryMapPoint";

/**
 * Projects a world point and returns its calibrated pixel Jacobians.
 *
 * Supply the world-to-camera pose and row-major camera intrinsics. Columns of
 * the camera Jacobian describe left rotation in radians and additive
 * translation in the camera frame. Point columns describe world coordinates.
 * The result gives camera depth in the same units as the pose and point.
 * Nonpositive depth returns null. Unrepresentable arithmetic throws.
 */
export function projectRecoveryMapPoint(
  pose: IAutoMovieRecoveryMapPose,
  point: Readonly<AutoMovieVector3Tuple>,
  intrinsic: readonly number[],
): IAutoMovieRecoveryMapProjection | null {
  /*
   * Project a finite world point and differentiate the calibrated pixel chart.
   * Rotation increments act on R alone on the left, while t has an independent
   * additive camera-frame increment. Point derivatives are in world coordinates.
   * Nonpositive depth has no supported projection and returns null.
   */
  const { rotated, camera: q }: IRecoveryMapPointCoordinates =
    transformRecoveryMapPoint(pose, point);
  if (q.some(isRecoveryCameraArithmeticOverflow))
    throw new Error("camera-map: nonrepresentable camera coordinates");
  if (q[2]! <= 0) return null;
  const { pixel, gradient }: IRecoveryMapProjectionChart =
    evaluateRecoveryMapProjectionChart(q, intrinsic);
  const skew: number[] = AutoMovieEngineMatrix3.skew(rotated);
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
