import type { IAutoMovieTransform } from "@automovie/interface";
import * as THREE from "three";

/**
 * Create a bone at its rest place.
 *
 * A bone is a rigid link, which only turns and moves. The size of a body is that of
 * its geometry and of the distances between its joints, which ground contact,
 * collision and framing measure. So a scale in the rest is not read.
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
