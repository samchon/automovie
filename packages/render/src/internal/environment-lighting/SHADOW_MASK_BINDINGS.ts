import type * as THREE from "three";

/** Track installed per-object hooks without serializing them with the mesh. */
export const SHADOW_MASK_BINDINGS: WeakSet<THREE.Mesh> = new WeakSet();
