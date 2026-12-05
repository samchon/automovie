import type { IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * Whether the rotation is already unit length.
 */
export function putDownTargetRigid(frame: IAutoMovieRigidTransform): boolean {
  const q: IAutoMovieRigidTransform["rotation"] = frame.rotation;
  return Math.abs(Math.hypot(q.x, q.y, q.z, q.w) - 1) <= 1e-6;
}
