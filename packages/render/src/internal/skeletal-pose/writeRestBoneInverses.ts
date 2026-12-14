import type { IAutoMovieTransform } from "@automovie/interface";
import * as THREE from "three";

import { isHelperStretchSkeleton } from "./isHelperStretchSkeleton";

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
 * {@link HelperStretchSkeleton} then recomputes its stretch conjugation from
 * the rewritten inverses.
 *
 * @param root The instance root; the terminal identity of every chain.
 * @param restLocals Rest local transform of every rig object a skeleton slot
 *   can reach: humanoid bones, helper frames and their identity stretch bones,
 *   and roll helpers, with the update's new rests already substituted.
 * @param skeletons The skin skeletons to rewrite; part skins bind explicit
 *   inverse binds that no bone rest frame moves, so they stay out.
 */
export function writeRestBoneInverses(
  root: THREE.Object3D,
  restLocals: ReadonlyMap<THREE.Object3D, IAutoMovieTransform>,
  skeletons: Iterable<THREE.Skeleton>,
): void {
  const worlds: Map<THREE.Object3D, THREE.Matrix4> = new Map();
  const position: THREE.Vector3 = new THREE.Vector3();
  const rotation: THREE.Quaternion = new THREE.Quaternion();
  const unit: THREE.Vector3 = new THREE.Vector3(1, 1, 1);

  function restWorld(object: THREE.Object3D): THREE.Matrix4 {
    const cached: THREE.Matrix4 | undefined = worlds.get(object);
    if (cached !== undefined) return cached;
    if (object === root) {
      const identity: THREE.Matrix4 = new THREE.Matrix4();
      worlds.set(object, identity);
      return identity;
    }
    const rest: IAutoMovieTransform | undefined = restLocals.get(object);
    const parent: THREE.Object3D | null = object.parent;
    if (rest === undefined || parent === null)
      throw new Error(
        `rest-shape update reached a skeleton bone outside the model's rig (${object.name})`,
      );
    const world: THREE.Matrix4 = new THREE.Matrix4().compose(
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
    );
    world.premultiply(restWorld(parent));
    worlds.set(object, world);
    return world;
  }

  for (const skeleton of skeletons) {
    for (const [j, bone] of skeleton.bones.entries()) {
      const inverse: THREE.Matrix4 | undefined = skeleton.boneInverses[j];
      const world: THREE.Matrix4 = restWorld(bone);
      if (inverse === undefined) skeleton.boneInverses.push(world.clone().invert());
      else inverse.copy(world).invert();
    }
    if (isHelperStretchSkeleton(skeleton)) skeleton.refreshBinds();
  }
}
