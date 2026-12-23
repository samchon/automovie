import type * as THREE from "three";

import type { IRestagedMaterial } from "./IRestagedMaterial";

/** The meshes whose material a practical surface cue has replaced. */
export const RESTAGED_MATERIALS: WeakMap<THREE.Mesh, IRestagedMaterial> =
  new WeakMap();
