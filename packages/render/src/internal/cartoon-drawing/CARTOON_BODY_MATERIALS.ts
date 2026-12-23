import type * as THREE from "three";

/** The depth and body materials made for each source material, by deformation. */
export const CARTOON_BODY_MATERIALS: WeakMap<
  THREE.Material,
  Map<string, THREE.ShaderMaterial>
> = new WeakMap();
