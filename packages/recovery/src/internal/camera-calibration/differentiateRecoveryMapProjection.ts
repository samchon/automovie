import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieRecoveryMapLocalCurvature,
  IAutoMovieRecoveryMapPose,
} from "@automovie/interface";

import type { IRecoveryMapPointCoordinates } from "./IRecoveryMapPointCoordinates";
import type { IRecoveryMapProjectionChart } from "./IRecoveryMapProjectionChart";
import { differentiateRecoveryMapTangent } from "./differentiateRecoveryMapTangent";
import { evaluateRecoveryMapProjectionChart } from "./evaluateRecoveryMapProjectionChart";
import { isRecoveryCameraArithmeticOverflow } from "./isRecoveryCameraArithmeticOverflow";
import { transformRecoveryMapPoint } from "./transformRecoveryMapPoint";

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
    isRecoveryCameraArithmeticOverflow(q[0]!) ||
    isRecoveryCameraArithmeticOverflow(q[1]!) ||
    isRecoveryCameraArithmeticOverflow(q[2]!) ||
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
      const t0: number = pose.translation[0]!;
      const t1: number = pose.translation[1]!;
      const t2: number = pose.translation[2]!;
      const norm: number = AutoMovieGeometryMath.hypot(t0, t1, t2);
      if (norm <= 0) return null;
      const squared: number = norm * norm;
      const fourth: number = squared * squared;
      const tan0 = tangent[0]!;
      const tan1 = tangent[1]!;
      const prod0: number = tan0[0] * t0 + tan0[1] * t1 + tan0[2] * t2;
      const prod1: number = tan1[0] * t0 + tan1[1] * t1 + tan1[2] * t2;
      if (
        isRecoveryCameraArithmeticOverflow(squared) ||
        isRecoveryCameraArithmeticOverflow(fourth) ||
        isRecoveryCameraArithmeticOverflow(prod0) ||
        isRecoveryCameraArithmeticOverflow(prod1)
      )
        return null;
      const differential: [number, number, number][] | null =
        differentiateRecoveryMapTangent(pose.translation, tangent);
      if (differential === null) return null;
      const products: readonly [number, number] = [prod0, prod1];
      const dot00: number =
        tan0[0] * tan0[0] + tan0[1] * tan0[1] + tan0[2] * tan0[2];
      const dot01: number =
        tan0[0] * tan1[0] + tan0[1] * tan1[1] + tan0[2] * tan1[2];
      const dot11: number =
        tan1[0] * tan1[0] + tan1[1] * tan1[1] + tan1[2] * tan1[2];
      for (let axis: number = 0; axis < 2; axis++) {
        const tanA = tangent[axis]!;
        const prodA: number = products[axis]!;
        for (let component: number = 0; component < 3; component++) {
          first[component]![3 + axis] = differential[axis]![component]!;
          const tComp: number = pose.translation[component]!;
          const tanAComp: number = tanA[component]!;
          const secCompAxis: number[] = second[component]![3 + axis]!;
          for (let other: number = 0; other < 2; other++) {
            const dot: number =
              axis === other ? (axis === 0 ? dot00 : dot11) : dot01;
            const prodO: number = products[other]!;
            secCompAxis[3 + other] =
              -(
                tanAComp * prodO +
                tangent[other]![component]! * prodA +
                tComp * dot
              ) /
                squared +
              (3 * tComp * prodA * prodO) / fourth;
          }
        }
      }
    }
  }
  const f0: number[] = first[0]!;
  const f1: number[] = first[1]!;
  const f2: number[] = first[2]!;
  for (let axis: number = 0; axis < 3; axis++) {
    const c0: number = pose.rotation[axis]!;
    const c1: number = pose.rotation[3 + axis]!;
    const c2: number = pose.rotation[6 + axis]!;
    f0[count + axis] = c0;
    f1[count + axis] = c1;
    f2[count + axis] = c2;
    if (count > 0) {
      const col: number = count + axis;
      // rotation = 0: cross(0, col, c): c=0 -> 0, c=1 -> -c2, c=2 -> c1
      second[0]![col]![0] = 0;
      second[0]![0]![col] = 0;
      second[1]![col]![0] = -c2;
      second[1]![0]![col] = -c2;
      second[2]![col]![0] = c1;
      second[2]![0]![col] = c1;
      // rotation = 1: cross(1, col, c): c=0 -> c2, c=1 -> 0, c=2 -> -c0
      second[0]![col]![1] = c2;
      second[0]![1]![col] = c2;
      second[1]![col]![1] = 0;
      second[1]![1]![col] = 0;
      second[2]![col]![1] = -c0;
      second[2]![1]![col] = -c0;
      // rotation = 2: cross(2, col, c): c=0 -> -c1, c=1 -> c0, c=2 -> 0
      second[0]![col]![2] = -c1;
      second[0]![2]![col] = -c1;
      second[1]![col]![2] = c0;
      second[1]![2]![col] = c0;
      second[2]![col]![2] = 0;
      second[2]![2]![col] = 0;
    }
  }
  const jacobian: number[][] = [];
  const hessians: number[][][] = [];
  const q2: number = q[2]!;
  const s0: number[][] = second[0]!;
  const s1: number[][] = second[1]!;
  const s2: number[][] = second[2]!;
  for (let pixelAxis: number = 0; pixelAxis < 2; pixelAxis++) {
    const grad: readonly number[] = gradient[pixelAxis]!;
    const g0: number = grad[0]!;
    const g1: number = grad[1]!;
    const g2: number = grad[2]!;
    const q02: number = -g0 / q2;
    const q12: number = -g1 / q2;
    const q22: number = -(g2 + g2) / q2;
    const local: number[] = new Array<number>(width);
    const hessian: number[][] = new Array<number[]>(width);
    for (let i: number = 0; i < width; i++)
      hessian[i] = new Array<number>(width);
    for (let axis: number = 0; axis < width; axis++) {
      const f0a: number = f0[axis]!;
      const f1a: number = f1[axis]!;
      const f2a: number = f2[axis]!;
      const locVal: number = g0 * f0a + g1 * f1a + g2 * f2a;
      if (isRecoveryCameraArithmeticOverflow(locVal)) return null;
      local[axis] = locVal;
      const s0a: number[] = s0[axis]!;
      const s1a: number[] = s1[axis]!;
      const s2a: number[] = s2[axis]!;
      const hAxis: number[] = hessian[axis]!;
      for (let other: number = axis; other < width; other++) {
        const f0o: number = f0[other]!;
        const f1o: number = f1[other]!;
        const f2o: number = f2[other]!;
        let value: number = g0 * s0a[other]! + f0a * q02 * f2o;
        value += g1 * s1a[other]! + f1a * q12 * f2o;
        value +=
          g2 * s2a[other]! +
          f2a * q02 * f0o +
          f2a * q12 * f1o +
          f2a * q22 * f2o;
        if (isRecoveryCameraArithmeticOverflow(value)) return null;
        hessian[other]![axis] = value;
        hAxis[other] = value;
      }
    }
    jacobian.push(local);
    hessians.push(hessian);
  }
  if (
    isRecoveryCameraArithmeticOverflow(pixel[0]) ||
    isRecoveryCameraArithmeticOverflow(pixel[1])
  )
    return null;
  return { pixel, jacobian, hessians };
}
