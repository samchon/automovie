import type * as THREE from "three";

/**
 * Registry of `material.onBeforeRender` hooks installed by
 * `applySparseMorphMaterial`, so stock-surface admission admits AutoMovie's
 * own sparse morph uniform binder while continuing to refuse arbitrary hooks.
 */
export const SPARSE_MORPH_MATERIAL_HOOKS: WeakSet<
  THREE.Material["onBeforeRender"]
> = new WeakSet();
