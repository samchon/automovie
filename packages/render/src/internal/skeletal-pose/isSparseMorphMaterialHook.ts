import type * as THREE from "three";

import { SPARSE_MORPH_MATERIAL_HOOKS } from "./SPARSE_MORPH_MATERIAL_HOOKS";

/** Whether `hook` is an AutoMovie sparse morph `material.onBeforeRender` binder. */
export function isSparseMorphMaterialHook(
  hook: THREE.Material["onBeforeRender"],
): boolean {
  return SPARSE_MORPH_MATERIAL_HOOKS.has(hook);
}
