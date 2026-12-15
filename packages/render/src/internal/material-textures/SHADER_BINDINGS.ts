import type * as THREE from "three";

import type { IShaderBinding } from "./IShaderBinding";

/** Live bindings remain local to each material and appearance clone. */
export const SHADER_BINDINGS: WeakMap<THREE.Material, IShaderBinding[]> =
  new WeakMap();
