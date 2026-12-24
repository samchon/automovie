import type * as THREE from "three";

import type { IHiddenMesh } from "./IHiddenMesh";

/**
 * The meshes the pose pass hides in a scene it is applied to, with what the
 * production had shown, for what still asks which surfaces are drawn.
 */
export const POSE_HIDDEN_MESHES: WeakMap<
  THREE.Scene,
  readonly IHiddenMesh[]
> = new WeakMap();
