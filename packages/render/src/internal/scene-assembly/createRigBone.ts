import type { IAutoMovieTransform } from "@automovie/interface";
import * as THREE from "three";

/**
 * Create a bone at its rest place. The rest scale of a rig bone is not read:
 * `resolvePose` composes rotation and translation only, so ground contact,
 * collision and framing measure the unscaled body (#1052).
 *
 * @todo The engine's resolved bone carries no scale
 *   (`IAutoMovieResolvedBone`). Once it does, the rest scale is written here.
 */
export function createRigBone(
  name: string,
  { translation, rotation }: IAutoMovieTransform,
): THREE.Bone {
  const bone: THREE.Bone = new THREE.Bone();
  bone.name = name;
  bone.position.set(translation.x, translation.y, translation.z);
  bone.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
  return bone;
}
