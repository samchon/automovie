import type * as THREE from "three";

import { DRAW_BINDING_HOOKS } from "./DRAW_BINDING_HOOKS";

/** Whether a material's hook does nothing but run its draw bindings. */
export function isDrawBindingHook(
  hook: THREE.Material["onBeforeRender"],
): boolean {
  return DRAW_BINDING_HOOKS.has(hook);
}
