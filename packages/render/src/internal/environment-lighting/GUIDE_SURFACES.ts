import type * as THREE from "three";

/**
 * Meshes built to guide the structural passes. They describe where a subject
 * can stand, not a solid, so they neither cast nor receive a shadow. The
 * builder of such a mesh enters it here.
 */
export const GUIDE_SURFACES: WeakSet<THREE.Object3D> = new WeakSet();
