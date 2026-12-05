import type { IAutoMovieTransform } from "@automovie/interface";
import type * as THREE from "three";

/**
 * Snapshot local source translation, quaternion and scale before formation
 * updates overwrite the host's scene wrapper. Translation is metres and the
 * quaternion is XYZW. Every component is copied, so later writes cannot turn
 * the next frame's input into the runtime's own previous output.
 */
export function objectTransform(object: THREE.Object3D): IAutoMovieTransform {
  return {
    translation: point(object.position),
    rotation: quaternion(object.quaternion),
    scale: point(object.scale),
  };
}

function point(
  value: IAutoMovieTransform["translation"],
): IAutoMovieTransform["translation"] {
  return {
    x: value.x,
    y: value.y,
    z: value.z,
  };
}

function quaternion(
  value: IAutoMovieTransform["rotation"],
): IAutoMovieTransform["rotation"] {
  return {
    x: value.x,
    y: value.y,
    z: value.z,
    w: value.w,
  };
}
