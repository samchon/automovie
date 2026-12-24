import type { IAutoMovieTransform } from "@automovie/interface";
import * as THREE from "three";

import type { IRestBoneInversesWorkspace } from "./IRestBoneInversesWorkspace";
import { isDualQuaternionSkeleton } from "./isDualQuaternionSkeleton";

/**
 * Rewrite each skeleton's inverse binds for new bone rest frames without
 * disturbing the live pose (#5154).
 *
 * An inverse bind is the inverse of its bone's rest world in the instance
 * root's frame, composed down the parent chain as `updateMatrixWorld` composes
 * it: `compose(translation, rotation, unit scale)` under the parent's world,
 * rest scale ignored as the rig convention pins. Recomputing that product
 * closed-form bit-matches the construction's inverse binds, while reading no
 * `matrixWorld`, so the live articulation, helper poses and any scene the
 * instance was added to cannot leak into the result. A
 * {@link DualQuaternionSkeleton} then recomputes its stretch conjugation and its
 * bones' rotations at bind from the rewritten frames.
 *
 * Passing a per-instance `workspace` reuses the cached rest-world `Matrix4`
 * slots across slider frames with zero steady-state allocations.
 *
 * @param root The instance root; the terminal identity of every chain.
 * @param restLocals Rest local transform of every rig object a skeleton slot
 *   can reach: bones, helper frames and their identity stretch bones,
 *   and roll helpers, with the update's new rests already substituted.
 * @param skeletons The skin skeletons to rewrite; part skins bind explicit
 *   inverse binds that no bone rest frame moves, so they stay out.
 * @param workspace Optional per-instance reusable rest-world matrix cache.
 */
export function writeRestBoneInverses(
  root: THREE.Object3D,
  restLocals: ReadonlyMap<THREE.Object3D, IAutoMovieTransform>,
  skeletons: Iterable<THREE.Skeleton>,
  workspace?: IRestBoneInversesWorkspace,
): void {
  const entries: Map<
    THREE.Object3D,
    { readonly matrix: THREE.Matrix4; stamp: number }
  > = workspace?.entries ?? new Map();
  const stamp: number = workspace === undefined ? 1 : ++workspace.stamp;
  const position: THREE.Vector3 = workspace?.position ?? new THREE.Vector3();
  const rotation: THREE.Quaternion =
    workspace?.rotation ?? new THREE.Quaternion();
  const unit: THREE.Vector3 = workspace?.unit ?? new THREE.Vector3(1, 1, 1);

  function restWorld(object: THREE.Object3D): THREE.Matrix4 {
    let entry: { readonly matrix: THREE.Matrix4; stamp: number } | undefined =
      entries.get(object);
    if (entry !== undefined && entry.stamp === stamp) return entry.matrix;
    if (object === root) {
      if (entry === undefined) {
        entry = { matrix: new THREE.Matrix4(), stamp };
        entries.set(object, entry);
      } else {
        entry.matrix.identity();
        entry.stamp = stamp;
      }
      return entry.matrix;
    }
    const rest: IAutoMovieTransform | undefined = restLocals.get(object);
    const parent: THREE.Object3D | null = object.parent;
    if (rest === undefined || parent === null)
      throw new Error(
        `rest-shape update reached a skeleton bone outside the model's rig (${object.name})`,
      );
    const parentWorld: THREE.Matrix4 = restWorld(parent);
    if (entry === undefined) {
      entry = { matrix: new THREE.Matrix4(), stamp };
      entries.set(object, entry);
    } else {
      entry.stamp = stamp;
    }
    entry.matrix
      .compose(
        position.set(
          rest.translation.x,
          rest.translation.y,
          rest.translation.z,
        ),
        rotation.set(
          rest.rotation.x,
          rest.rotation.y,
          rest.rotation.z,
          rest.rotation.w,
        ),
        unit,
      )
      .premultiply(parentWorld);
    return entry.matrix;
  }

  for (const skeleton of skeletons) {
    for (let j: number = 0; j < skeleton.bones.length; ++j) {
      const bone: THREE.Bone = skeleton.bones[j]!;
      const inverse: THREE.Matrix4 | undefined = skeleton.boneInverses[j];
      const world: THREE.Matrix4 = restWorld(bone);
      if (inverse === undefined)
        skeleton.boneInverses.push(world.clone().invert());
      else inverse.copy(world).invert();
    }
    if (isDualQuaternionSkeleton(skeleton)) skeleton.refreshBinds(restWorld);
  }
}
