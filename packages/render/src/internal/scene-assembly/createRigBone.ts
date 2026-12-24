import type { IAutoMovieTransform } from "@automovie/interface";
import * as THREE from "three";

import { setDrawFault } from "../draw-faults/setDrawFault";

/**
 * Create a bone at its rest place.
 *
 * A bone is a rigid link, which only turns and moves. The size of a body is that of
 * its geometry and of the distances between its joints, which ground contact,
 * collision and framing measure. So a scale in the rest is not drawn, and a fault says so.
 */
export function createRigBone(
  name: string,
  { translation, rotation, scale }: IAutoMovieTransform,
): THREE.Bone {
  const bone: THREE.Bone = new THREE.Bone();
  bone.name = name;
  bone.position.set(translation.x, translation.y, translation.z);
  bone.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
  if (scale.x !== 1 || scale.y !== 1 || scale.z !== 1) setDrawFault(bone, {
    code: "bone-scale-unread",
    message: `The bone "${name}" states the size ${scale.x}, ${scale.y}, ${scale.z} at rest and is drawn at 1. Put the size into its geometry and into the places of the joints below it.`,
  });
  return bone;
}
