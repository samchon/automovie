import * as THREE from "three";

/** The three.js wrapping of one canonical sampler wrap mode. */
export function wrapMode(value: "clamp" | "repeat" | "mirror"): THREE.Wrapping {
  return value === "clamp"
    ? THREE.ClampToEdgeWrapping
    : value === "repeat"
      ? THREE.RepeatWrapping
      : THREE.MirroredRepeatWrapping;
}
