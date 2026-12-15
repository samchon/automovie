import type * as THREE from "three";

/** WebGLShadowMap can clamp mapSize in place to the device's texture limit. */
export const SHADOW_MAP_REQUESTS: WeakMap<THREE.LightShadow, number> = new WeakMap();
