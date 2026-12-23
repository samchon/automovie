import type * as THREE from "three";

/**
 * The uniforms every scattering material shares, set around one draw by
 * `drawWithSubsurface`.
 *
 * Mode 0 draws the material as it is. Mode 1 writes its diffuse light without
 * its colour, and its radii, for the blur. Mode 2 takes the blurred light in
 * place of the fragment's own.
 */
export const SUBSURFACE_UNIFORMS: {
  readonly subsurfaceMode: THREE.IUniform<number>;
  readonly subsurfaceLight: THREE.IUniform<THREE.Texture | null>;
} = {
  subsurfaceMode: { value: 0 },
  subsurfaceLight: { value: null },
};
