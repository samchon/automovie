import type * as THREE from "three";

import type { DrawBinding } from "./DrawBinding";

/**
 * Each material's draw bindings, kept outside `userData` so that a clone or a
 * JSON copy of the material never copies live uniforms.
 */
export const DRAW_BINDINGS: WeakMap<THREE.Material, readonly DrawBinding[]> =
  new WeakMap();
