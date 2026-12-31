import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IPhotoPart } from "../../photo/IPhotoPart";
import type { IPhotoFacePoint } from "../../photo/runtime/structures/IPhotoFacePoint";
import type { IPhotoPartTurn } from "./IPhotoPartTurn";

/**
 * Turn a known shape onto its points in a photo under scaled orthographic
 * projection. Points the photo does not show are left out.
 *
 * With centred shape points Q_i, weights w_i and G = sum w_i Q_i Q_i^T, the 2
 * by 3 matrix M minimizing sum w_i |M Q_i - q_i|^2 is sum w_i q_i (G^-1 Q_i)^T,
 * the affine camera of Hartley and Zisserman (Multiple View Geometry, 2nd ed.,
 * algorithm 7.2). Its two rows become orthonormal through their polar factor,
 * the nearest such pair in the Frobenius norm. With S = M M^T, d = sqrt(det S)
 * and t = sqrt(trace S + 2d), the square root of S is (S + d I) / t (Levinger,
 * The square root of a 2x2 matrix, Math. Mag. 53, 1980), so S^(-1/2) =
 * (adj S + d I) / (d t). The third row is the cross product, so the rotation is
 * proper. A mirrored photo of a symmetric part fits as the mirrored turn.
 *
 * @returns Null when the visible points span no volume or no picture area.
 */
export function estimatePhotoPartPose(
  shape: IPhotoPart["shape"],
  places: ReadonlyMap<string, IPhotoFacePoint>,
): IPhotoPartTurn | null {
  const sites: [IPhotoPart.ISite, IPhotoFacePoint][] = Object.entries(shape).flatMap(
    (
      [name, site]: [string, IPhotoPart.ISite],
    ): [IPhotoPart.ISite, IPhotoFacePoint][] => {
      const place: IPhotoFacePoint | undefined = places.get(name);
      return place ? [[site, place]] : [];
    },
  );
  if (sites.length < 4) return null;
  const total: number = sites.reduce(
    (sum: number, [{ weight }]): number => sum + weight,
    0,
  );
  const centre: number[] = [0, 1, 2].map((k: number): number =>
    sites.reduce((sum: number, [{ position, weight }]): number => sum + weight * position[k]!, 0) / total);
  const around: IPhotoFacePoint = {
    x: sites.reduce((sum: number, [{ weight }, { x }]): number => sum + weight * x, 0) / total,
    y: sites.reduce((sum: number, [{ weight }, { y }]): number => sum + weight * y, 0) / total,
  };
  const gram: number[][] = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  const right: number[] = [0, 0, 0];
  const up: number[] = [0, 0, 0];
  for (const [{ position, weight }, { x, y }] of sites) {
    const q: number[] = position.map(
      (value: number, k: number): number => value - centre[k]!,
    );
    for (let j: number = 0; j < 3; ++j) {
      for (let k: number = 0; k < 3; ++k)
        gram[j]![k]! += weight * q[j]! * q[k]!;
      right[j]! += weight * (x - around.x) * q[j]!;
      // Photo rows run down and camera y runs up.
      up[j]! -= weight * (y - around.y) * q[j]!;
    }
  }
  const solve: ((right: readonly number[]) => number[]) | null = AutoMovieGeometryMath.prepareLinearSystem(
    gram,
  );
  if (solve === null) return null;
  const u: number[] = solve(right);
  const v: number[] = solve(up);
  const a: number = u[0]! * u[0]! + u[1]! * u[1]! + u[2]! * u[2]!;
  const b: number = u[0]! * v[0]! + u[1]! * v[1]! + u[2]! * v[2]!;
  const c: number = v[0]! * v[0]! + v[1]! * v[1]! + v[2]! * v[2]!;
  const det: number = a * c - b * b;
  // A degenerate or overflowed camera fails the acceptance.
  const spans: boolean = det > 0 && det < Infinity;
  if (!spans) return null;
  const d: number = Math.sqrt(det);
  const k: number = 1 / (d * Math.sqrt(a + c + 2 * d));
  function row(
    first: readonly number[],
    other: readonly number[],
    share: number,
  ): AutoMovieVector3Tuple {
    return [
      (share * first[0]! - b * other[0]!) * k,
      (share * first[1]! - b * other[1]!) * k,
      (share * first[2]! - b * other[2]!) * k,
    ];
  }
  const x: AutoMovieVector3Tuple = row(u, v, c + d);
  const y: AutoMovieVector3Tuple = row(v, u, a + d);
  const z: AutoMovieVector3Tuple = [
    x[1] * y[2] - x[2] * y[1],
    x[2] * y[0] - x[0] * y[2],
    x[0] * y[1] - x[1] * y[0],
  ];
  // Detects arithmetic overflow in the polar rotation rows.
  if ([...x, ...y, ...z].some(AutoMovieGeometryMath.overflowsBinary64))
    return null;

  // Estimate depth-dependent radial perspective magnification orthogonal to the
  // affine projection {1, q_i} using the already-factored Gram solver.
  // Orthographic projections (including anisotropic width changes) have zero
  // affine residual and yield 0; close-up pinhole views yield positive kappa * deltaZ.
  let minDepth: number = Infinity;
  let maxDepth: number = -Infinity;
  let meanBx: number = 0;
  let meanBy: number = 0;
  const centeredQ: [number, number, number][] = new Array<[number, number, number]>(sites.length);
  const residual2D: [number, number][] = new Array<[number, number]>(sites.length);
  const basisB: [number, number][] = new Array<[number, number]>(sites.length);
  for (let i: number = 0; i < sites.length; ++i) {
    const [{ position, weight }, { x: px, y: py }] = sites[i]!;
    const q0: number = position[0] - centre[0]!;
    const q1: number = position[1] - centre[1]!;
    const q2: number = position[2] - centre[2]!;
    centeredQ[i] = [q0, q1, q2];
    const hatX: number = u[0]! * q0 + u[1]! * q1 + u[2]! * q2;
    const hatY: number = v[0]! * q0 + v[1]! * q1 + v[2]! * q2;
    residual2D[i] = [px - around.x - hatX, -(py - around.y) - hatY];
    const depth: number = z[0] * q0 + z[1] * q1 + z[2] * q2;
    if (depth < minDepth) minDepth = depth;
    if (depth > maxDepth) maxDepth = depth;
    const bx: number = depth * hatX;
    const by: number = depth * hatY;
    basisB[i] = [bx, by];
    meanBx += weight * bx;
    meanBy += weight * by;
  }
  meanBx /= total;
  meanBy /= total;
  const rhsBx: number[] = [0, 0, 0];
  const rhsBy: number[] = [0, 0, 0];
  for (let i: number = 0; i < sites.length; ++i) {
    const [{ weight }] = sites[i]!;
    const [q0, q1, q2] = centeredQ[i]!;
    const dbx: number = basisB[i]![0] - meanBx;
    const dby: number = basisB[i]![1] - meanBy;
    rhsBx[0]! += weight * dbx * q0;
    rhsBx[1]! += weight * dbx * q1;
    rhsBx[2]! += weight * dbx * q2;
    rhsBy[0]! += weight * dby * q0;
    rhsBy[1]! += weight * dby * q1;
    rhsBy[2]! += weight * dby * q2;
  }
  const coefBx: number[] = solve(rhsBx);
  const coefBy: number[] = solve(rhsBy);
  let numKappa: number = 0;
  let denKappa: number = 0;
  for (let i: number = 0; i < sites.length; ++i) {
    const [{ weight }] = sites[i]!;
    const [q0, q1, q2] = centeredQ[i]!;
    const [ex, ey] = residual2D[i]!;
    const rx: number =
      basisB[i]![0] - meanBx - (coefBx[0]! * q0 + coefBx[1]! * q1 + coefBx[2]! * q2);
    const ry: number =
      basisB[i]![1] - meanBy - (coefBy[0]! * q0 + coefBy[1]! * q1 + coefBy[2]! * q2);
    numKappa += weight * (ex * rx + ey * ry);
    denKappa += weight * (rx * rx + ry * ry);
  }
  const depthSpan: number = maxDepth - minDepth;
  const rawKappa: number = denKappa > 1e-18 ? numKappa / denKappa : 0;
  const perspectiveDistortion: number =
    rawKappa > 0 && rawKappa < Infinity && depthSpan > 0
      ? rawKappa * depthSpan
      : 0;

  const degrees: number = 180 / Math.PI;
  function tilt(axis: number): number {
    return AutoMovieGeometryMath.asin(Math.min(1, Math.abs(axis))) * degrees;
  }
  return {
    // The rotation is Rz(roll) Rx(-pitch) Ry(yaw), so z[1] is -sin(pitch).
    pose: {
      yaw: AutoMovieGeometryMath.atan2(-z[0], z[2]) * degrees,
      pitch:
        -AutoMovieGeometryMath.asin(Math.min(1, Math.max(-1, z[1]))) * degrees,
      roll: AutoMovieGeometryMath.atan2(-x[1], y[1]) * degrees,
    },
    rotation: [x, y, z],
    tilt: Math.max(tilt(z[0]), tilt(z[1])),
    perspectiveDistortion,
  };
}
