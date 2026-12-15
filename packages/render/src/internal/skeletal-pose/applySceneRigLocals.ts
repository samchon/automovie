import type {
  AutoMovieHumanoidBone,
  IAutoMovieRigLocalTransform,
} from "@automovie/interface";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { invalidateSkinnedPose } from "./invalidateSkinnedPose";
import { validateRigLocal } from "./validateRigLocal";
import { writeRigLocal } from "./writeRigLocal";

/**
 * Display complete evaluator-produced bone locals, including translations
 * caused by omitted intermediate joints. Values are absolute parent-relative
 * transforms, rather than deltas from the build's rest pose. `root` places
 * the model in its parent's frame. Every written scale becomes one.
 *
 * The map must contain exactly the target's mapped bone slots. Before any
 * mutation, rejects missing or extra slots, malformed tuples and quaternions
 * whose squared norm differs from one by over 1e-6. An empty map is valid for
 * a nonrigged target. No quaternion is normalized.
 *
 * Refreshes local and world matrices, including changed ancestors, and
 * invalidates skinned bounds and CPU pose caches. The caller owns semantic
 * evaluation, morph weights, imported-runtime flushing and rendering.
 */
export function applySceneRigLocals(
  target: IAutoMovieRenderModelObject,
  locals: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieRigLocalTransform>,
  root: IAutoMovieRigLocalTransform,
): void {
  validateRigLocal(root, "root");
  if (locals.size !== target.bones.size)
    throw new Error(
      "Rig locals must contain exactly the target's mapped bones",
    );
  for (const bone of target.bones.keys()) {
    const local: IAutoMovieRigLocalTransform | undefined = locals.get(bone);
    if (local === undefined)
      throw new Error(`Rig locals omit mapped bone "${bone}"`);
    validateRigLocal(local, bone);
  }

  // Parent-folded joint motion changes translations as well as rotations.
  // Explicit local updates also support a target with matrixAutoUpdate off.
  writeRigLocal(target.object, root);
  for (const [bone, local] of locals)
    writeRigLocal(target.bones.get(bone)!, local);

  // SkinnedMesh.updateMatrixWorld also refreshes bindMatrixInverse; the
  // similarly named Object3D.updateWorldMatrix does not invoke that override.
  target.object.parent?.updateWorldMatrix(true, false);
  target.object.updateMatrixWorld(true);
  invalidateSkinnedPose(target.object);
}
