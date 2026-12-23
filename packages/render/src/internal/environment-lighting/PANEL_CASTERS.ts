import type * as THREE from "three";

/** The point light within each area light that casts its shadow. */
export const PANEL_CASTERS: WeakMap<THREE.Object3D, THREE.PointLight> =
  new WeakMap();
