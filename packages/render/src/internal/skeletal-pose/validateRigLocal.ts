import type { IAutoMovieRigLocalTransform } from "@automovie/interface";

/**
 * Refuse a malformed local before the adapter begins mutating its target.
 */
export function validateRigLocal(
  local: IAutoMovieRigLocalTransform,
  name: string,
): void {
  const t: IAutoMovieRigLocalTransform["translation"] = local.translation;
  const q: IAutoMovieRigLocalTransform["rotation"] = local.rotation;
  if (
    t.length !== 3 ||
    q.length !== 4 ||
    Math.abs(q[0] ** 2 + q[1] ** 2 + q[2] ** 2 + q[3] ** 2 - 1) > 1e-6
  )
    throw new Error(
      `Invalid rig local "${name}": expected metric TR and a unit quaternion`,
    );
}
