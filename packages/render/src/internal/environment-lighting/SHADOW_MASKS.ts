import type * as THREE from "three";

import type { IShadowMask } from "./IShadowMask";

/** The coverage state of each live depth or distance material that has one. */
export const SHADOW_MASKS: WeakMap<THREE.Material, IShadowMask> = new WeakMap();
