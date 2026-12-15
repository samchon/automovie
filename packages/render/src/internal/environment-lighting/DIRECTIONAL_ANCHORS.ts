import type * as THREE from "three";

/** Preserve the host's matrix updater while world anchoring is active. */
export const DIRECTIONAL_ANCHORS: WeakMap<
  THREE.DirectionalLight,
  { anchor: THREE.Vector3; update: () => void }
> = new WeakMap();
