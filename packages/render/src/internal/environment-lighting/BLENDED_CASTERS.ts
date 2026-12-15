import type * as THREE from "three";

/** Meshes whose current material alone suppresses casting. */
export const BLENDED_CASTERS: WeakSet<THREE.Mesh> = new WeakSet();
