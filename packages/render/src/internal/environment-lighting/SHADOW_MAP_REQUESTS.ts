import type * as THREE from "three";

import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";

/** WebGLShadowMap can clamp mapSize in place to the device's texture limit. */
export const SHADOW_MAP_REQUESTS: ISymbolSlot<THREE.LightShadow, number> =
  createSymbolSlot("automovieShadowMapRequests");
