import type { IPhotoFacePoint } from "../../photo/runtime/structures/IPhotoFacePoint";
import type { IPhotoFacePoseFit } from "./IPhotoFacePoseFit";
import { PHOTO_FACE_POSE_MODEL } from "./PHOTO_FACE_POSE_MODEL";

/**
 * Fit MediaPipe's canonical face to Face Mesh landmarks under scaled
 * orthographic projection.
 *
 * MediaPipe fits the same weighted Procrustes basis with depth. Without depth,
 * the affine camera is the weighted least-squares estimate of Hartley and
 * Zisserman (Multiple View Geometry, 2nd ed., algorithm 7.2). Its two rows
 * become orthonormal through their polar factor, the nearest such pair in the
 * Frobenius norm. With S = M M^T, d = sqrt(det S) and t = sqrt(trace S + 2d),
 * the square root of S is (S + d I) / t (Levinger, The square root of a 2x2
 * matrix, Math. Mag. 53, 1980), so S^(-1/2) = (adj S + d I) / (d t). The third
 * row is the cross product, so the rotation is proper. A mirrored photo of a
 * symmetric face fits as the mirrored pose.
 *
 * @returns Null when a basis landmark is missing or not finite, or the affine
 *   camera has rank below two.
 */
export function estimatePhotoFacePose(
  points: readonly IPhotoFacePoint[],
): IPhotoFacePoseFit | null {
  const m: [number, number, number][] = [
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (const [k, id] of PHOTO_FACE_POSE_MODEL.ids.entries()) {
    const point: IPhotoFacePoint | undefined = points[id];
    if (!point) return null;
    const c: [number, number, number] = PHOTO_FACE_POSE_MODEL.coefficients[k]!;
    // Photo rows run down and camera y runs up.
    for (let j: number = 0; j < 3; ++j) {
      m[0]![j] = m[0]![j]! + point.x * c[j]!;
      m[1]![j] = m[1]![j]! - point.y * c[j]!;
    }
  }
  const [u, v] = m as [[number, number, number], [number, number, number]];
  const a: number = u[0] * u[0] + u[1] * u[1] + u[2] * u[2];
  const b: number = u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const c: number = v[0] * v[0] + v[1] * v[1] + v[2] * v[2];
  const det: number = a * c - b * b;
  // Plain positive acceptance rejects degenerate, overflowed, or undetected landmarks.
  if (det > 0 && det < Infinity) {
    const d: number = Math.sqrt(det);
    const k: number = 1 / (d * Math.sqrt(a + c + 2 * d));
    const x: [number, number, number] = [0, 1, 2].map(
      (j: number): number => ((c + d) * u[j]! - b * v[j]!) * k,
    ) as
      [number, number, number];
    const y: [number, number, number] = [0, 1, 2].map(
      (j: number): number => ((a + d) * v[j]! - b * u[j]!) * k,
    ) as
      [number, number, number];
    const z: [number, number, number] = [
      x[1] * y[2] - x[2] * y[1],
      x[2] * y[0] - x[0] * y[2],
      x[0] * y[1] - x[1] * y[0],
    ];
    // Plain positive acceptance rejects arithmetic overflow in the polar rotation rows.
    if ([...x, ...y, ...z].every((v: number): boolean => Math.abs(v) < Infinity)) {
      const degrees: number = 180 / Math.PI;
      return {
        // The rotation is Rz(roll) Rx(-pitch) Ry(yaw), so z[1] is -sin(pitch).
        pose: {
          yaw: Math.atan2(-z[0], z[2]) * degrees,
          pitch: -Math.asin(Math.min(1, Math.max(-1, z[1]))) * degrees,
          roll: Math.atan2(-x[1], y[1]) * degrees,
        },
        rotation: [x, y, z],
      };
    }
  }
  return null;
}
