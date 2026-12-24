import type * as THREE from "three";

/**
 * Whether masked surfaces share an edge pixel by its samples, 1, or cut it whole,
 * 0. Every material with the edge patch reads it, and `drawWithMaskEdges` sets it
 * around one draw.
 */
export const MASK_EDGE_UNIFORM: THREE.IUniform<number> = { value: 0 };
