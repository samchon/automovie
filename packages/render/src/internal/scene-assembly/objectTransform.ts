import type { IAutoMovieTransform } from "@automovie/interface";
import type * as THREE from "three";

/**
 * Snapshot local source translation, quaternion and scale before formation
 * updates overwrite the host's scene wrapper. Translation is metres and the
 * quaternion is XYZW. Every component is copied, so later writes cannot turn
 * the next frame's input into the runtime's own previous output.
 */
export function objectTransform(object: THREE.Object3D): IAutoMovieTransform {
  const { position, quaternion, scale } = object;
  return {
    translation: { x: position.x, y: position.y, z: position.z },
    rotation: {
      x: quaternion.x,
      y: quaternion.y,
      z: quaternion.z,
      w: quaternion.w,
    },
    scale: { x: scale.x, y: scale.y, z: scale.z },
  };
}
