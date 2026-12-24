import type * as THREE from "three";

import type { IShadowRole } from "./IShadowRole";

/**
 * The shadow role that a mesh's builder fixed. A mesh without one is a solid:
 * it casts and receives.
 */
export const SHADOW_ROLES: WeakMap<THREE.Object3D, IShadowRole> = new WeakMap();
