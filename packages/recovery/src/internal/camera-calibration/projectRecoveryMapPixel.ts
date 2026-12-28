import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type { IAutoMovieRecoveryMapPose } from "../contracts";

import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";

/**
 * Project a world point into calibrated pixel coordinates without allocating
 * or assembling camera and point Jacobians.
 *
 * Writes the projected `[u, v]` pixel into `out` and returns `true`, or
 * returns `false` when the point lies on or behind the camera plane.
 *
 * @throws When camera coordinates or projected pixel coordinates overflow.
 */
export function projectRecoveryMapPixel(
  pose: IAutoMovieRecoveryMapPose,
  point: Readonly<AutoMovieVector3Tuple>,
  intrinsic: readonly number[],
  out: AutoMovieVector2Tuple,
): boolean {
  const r: readonly number[] = pose.rotation;
  const t: Readonly<AutoMovieVector3Tuple> = pose.translation;
  const px: number = point[0];
  const py: number = point[1];
  const pz: number = point[2];
  const q0: number = r[0]! * px + r[1]! * py + r[2]! * pz + t[0];
  const q1: number = r[3]! * px + r[4]! * py + r[5]! * pz + t[1];
  const q2: number = r[6]! * px + r[7]! * py + r[8]! * pz + t[2];
  // Detects overflow of this operation's own camera transform.
  if (
    Math.abs(q0) === Infinity ||
    Math.abs(q1) === Infinity ||
    Math.abs(q2) === Infinity
  )
    throw new RecoverySolverRefusal(
      "nonfinite",
      "camera-map: nonrepresentable camera coordinates",
    );
  if (q2 <= 0) return false;
  const x: number = q0 / q2;
  const y: number = q1 / q2;
  const u: number = intrinsic[0]! * x + intrinsic[1]! * y + intrinsic[2]!;
  const v: number = intrinsic[4]! * y + intrinsic[5]!;
  if (Math.abs(u) === Infinity || Math.abs(v) === Infinity)
    throw new RecoverySolverRefusal(
      "nonfinite",
      "camera-map: nonrepresentable projection derivative",
    );
  out[0] = u;
  out[1] = v;
  return true;
}
