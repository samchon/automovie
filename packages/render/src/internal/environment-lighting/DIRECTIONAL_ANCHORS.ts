import type * as THREE from "three";

import type { IDirectionalAnchor } from "./IDirectionalAnchor";

/** Lights whose place in the world this package holds. */
export const DIRECTIONAL_ANCHORS: WeakMap<THREE.DirectionalLight, IDirectionalAnchor> = new WeakMap();
