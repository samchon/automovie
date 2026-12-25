import type * as THREE from "three";

import type { ISymbolTag } from "../scene-assembly/ISymbolTag";
import { createSymbolTag } from "../scene-assembly/createSymbolTag";

/**
 * The `material.onBeforeRender` hooks that only run draw bindings, so that a
 * reader which refuses unknown hooks still admits them.
 */
export const DRAW_BINDING_HOOKS: ISymbolTag<THREE.Material["onBeforeRender"]> =
  createSymbolTag("automovieDrawBindingHooks");
