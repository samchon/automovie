import type * as THREE from "three";

/**
 * Write the values of one draw into a material's uniforms: what differs
 * between two meshes of one material.
 */
export type DrawBinding = (
  renderer: THREE.WebGLRenderer,
  geometry: THREE.BufferGeometry,
  influences: readonly number[] | undefined,
) => void;
