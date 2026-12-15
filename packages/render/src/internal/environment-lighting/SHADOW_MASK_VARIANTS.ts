import type * as THREE from "three";

/** Last UV layout selected for each live depth or distance material. */
export const SHADOW_MASK_VARIANTS: WeakMap<THREE.Material, string> = new WeakMap();
