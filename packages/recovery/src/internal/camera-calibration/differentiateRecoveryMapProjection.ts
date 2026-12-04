import type {
  IAutoMovieRecoveryMapLocalCurvature,
  IAutoMovieRecoveryMapPose,
} from "@automovie/interface";
import { evaluateRecoveryMapProjectionChart } from "./evaluateRecoveryMapProjectionChart";
import { transformRecoveryMapPoint } from "./transformRecoveryMapPoint";
import { isRecoveryCameraArithmeticOverflow } from "./isRecoveryCameraArithmeticOverflow";
import type { IRecoveryMapProjectionChart } from "./evaluateRecoveryMapProjectionChart";
import type { IRecoveryMapPointCoordinates } from "./transformRecoveryMapPoint";
import { AutoMovieRecoveryCameraMap } from "../../observation/AutoMovieRecoveryCameraMap";

/**
 * Return pixel coordinates, a Jacobian and two Hessians for the current
 * pinhole map. Use `null` tangent for six ordinary camera coordinates, an
 * empty tangent for a fixed camera, or two directions for the seed sphere
 * chart. Rotations use radians, and point coordinates use the map gauge. An
 * unsupported depth or arithmetic returns `null`.
 */
export function differentiateRecoveryMapProjection(
  pose: IAutoMovieRecoveryMapPose,
  point: readonly [number, number, number],
  intrinsic: readonly number[],
  tangent: readonly (readonly [number, number, number])[] | null,
): IAutoMovieRecoveryMapLocalCurvature | null {
  if (
    pose.rotation.length !== 9 ||
    pose.translation.length !== 3 ||
    point.length !== 3 ||
    intrinsic.length !== 9 ||
    (tangent !== null && tangent.length !== 0 && tangent.length !== 2)
  )
    throw new Error("camera-curvature: owned local chart required");
  if (tangent !== null)
    for (let axis: number = 0; axis < tangent.length; axis++) {
      const row: readonly number[] | undefined = tangent[axis];
      if (row?.length !== 3)
        throw new Error("camera-curvature: owned local chart required");
    }
  const count: number = tangent === null ? 6 : tangent.length === 0 ? 0 : 5;
  const width: number = count + 3;
  const { rotated, camera: q }: IRecoveryMapPointCoordinates =
    transformRecoveryMapPoint(pose, point);
  // The curvature terms divide by the depth twice; a depth whose inverse square
  // overflows has no representable second derivative.
  const inverseDepth: number = 1 / q[2]!;
  // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
  if (
    q[2]! <= 0 ||
    q.some(isRecoveryCameraArithmeticOverflow) ||
    inverseDepth * inverseDepth === Infinity
  )
    return null;
  const { pixel, gradient }: IRecoveryMapProjectionChart =
    evaluateRecoveryMapProjectionChart(q, intrinsic);
  const first: number[][] = Array.from({ length: 3 }, (): number[] =>
    new Array<number>(width).fill(0),
  );
  const second: number[][][] = Array.from({ length: 3 }, (): number[][] =>
    Array.from({ length: width }, (): number[] =>
      new Array<number>(width).fill(0),
    ),
  );
  function cross(
    axis: number,
    value: readonly number[],
    component: number,
  ): number {
    return component === (axis + 1) % 3
      ? -value[(axis + 2) % 3]!
      : component === (axis + 2) % 3
        ? value[(axis + 1) % 3]!
        : 0;
  }
  if (count > 0) {
    for (let axis: number = 0; axis < 3; axis++)
      for (let component: number = 0; component < 3; component++) {
        first[component]![axis] = cross(axis, rotated, component);
        for (let other: number = 0; other < 3; other++)
          second[component]![axis]![other] =
            ((component === other ? rotated[axis]! : 0) +
              (component === axis ? rotated[other]! : 0)) /
              2 -
            (axis === other ? rotated[component]! : 0);
      }
    if (tangent === null) {
      for (let axis: number = 0; axis < 3; axis++) first[axis]![3 + axis] = 1;
    } else {
      const norm: number = Math.hypot(...pose.translation);
      if (norm <= 0) return null;
      const squared: number = norm * norm,
        fourth: number = squared * squared;
      const products: number[] = tangent.map((row: readonly number[]): number =>
        row.reduce(
          (sum: number, value: number, axis: number): number =>
            sum + value * pose.translation[axis]!,
          0,
        ),
      );
      if ([squared, fourth, ...products].some(isRecoveryCameraArithmeticOverflow)) return null;
      const differential: [number, number, number][] | null =
        AutoMovieRecoveryCameraMap.differentiateMapTangent(
          pose.translation,
          tangent,
        );
      if (differential === null) return null;
      for (let axis: number = 0; axis < 2; axis++)
        for (let component: number = 0; component < 3; component++) {
          first[component]![3 + axis] = differential[axis]![component]!;
          for (let other: number = 0; other < 2; other++) {
            const dot: number = tangent[axis]!.reduce(
              (sum: number, value: number, at: number): number =>
                sum + value * tangent[other]![at]!,
              0,
            );
            second[component]![3 + axis]![3 + other] =
              -(
                tangent[axis]![component]! * products[other]! +
                tangent[other]![component]! * products[axis]! +
                pose.translation[component]! * dot
              ) /
                squared +
              (3 *
                pose.translation[component]! *
                products[axis]! *
                products[other]!) /
                fourth;
          }
        }
    }
  }
  for (let axis: number = 0; axis < 3; axis++) {
    const column: number[] = [
      pose.rotation[axis]!,
      pose.rotation[3 + axis]!,
      pose.rotation[6 + axis]!,
    ];
    for (let component: number = 0; component < 3; component++) {
      first[component]![count + axis] = column[component]!;
      if (count > 0)
        for (let rotation: number = 0; rotation < 3; rotation++) {
          const mixedDerivative: number = cross(rotation, column, component);
          second[component]![count + axis]![rotation] = mixedDerivative;
          second[component]![rotation]![count + axis] = mixedDerivative;
        }
    }
  }
  const jacobian: number[][] = [],
    hessians: number[][][] = [];
  for (let pixelAxis: number = 0; pixelAxis < 2; pixelAxis++) {
    const local: number[] = new Array<number>(width).fill(0);
    const hessian: number[][] = Array.from({ length: width }, (): number[] =>
      new Array<number>(width).fill(0),
    );
    for (let axis: number = 0; axis < width; axis++) {
      for (let component: number = 0; component < 3; component++)
        local[axis]! +=
          gradient[pixelAxis]![component]! * first[component]![axis]!;
      for (let other: number = axis; other < width; other++) {
        let value: number = 0;
        for (let component: number = 0; component < 3; component++) {
          value +=
            gradient[pixelAxis]![component]! *
            second[component]![axis]![other]!;
          for (let next: number = 0; next < 3; next++) {
            const quotient: number =
              -(
                (next === 2 ? gradient[pixelAxis]![component]! : 0) +
                (component === 2 ? gradient[pixelAxis]![next]! : 0)
              ) / q[2]!;
            value += first[component]![axis]! * quotient * first[next]![other]!;
          }
        }
        hessian[other]![axis] = value;
        hessian[axis]![other] = value;
      }
    }
    if (
      local.some(isRecoveryCameraArithmeticOverflow) ||
      hessian.some((row: number[]): boolean => row.some(isRecoveryCameraArithmeticOverflow))
    )
      return null;
    jacobian.push(local);
    hessians.push(hessian);
  }
  if (pixel.some(isRecoveryCameraArithmeticOverflow)) return null;
  return { pixel, jacobian, hessians };
}
