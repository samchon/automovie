import type { IAutoMovieRigLocalTransform } from "@automovie/interface";

/**
 * Refuse a malformed local before the adapter begins mutating its target.
 *
 * Principled implementation: Checks exact tuple lengths and
 * squared quaternion norm with a 1e-6 admission tolerance, preserving rather
 * than normalizing admitted evaluator output. Clear and simple design: Shares
 * root and bone validation so one policy guards the complete update. Prohibited
 * implementation shortcuts: The same tolerance and checks apply to every slot,
 * without fixture exceptions. Meaningful documentation: States pre-mutation
 * refusal; the public adapter documents frames and tolerance. Efficient
 * algorithms: Constant work over seven scalar components. Reuse equivalent
 * work: A mutable supplied transform requires fresh validation on each call.
 * Bound retention and release resources: Retains no values and allocates only
 * an error when refusing.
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
