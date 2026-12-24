import type * as THREE from "three";

import type { IFollowedMorphWeight } from "./IFollowedMorphWeight";

/**
 * The weights that each mesh takes from another piece of its part, for targets
 * that reached it by an edit after the pose writers were prepared.
 */
export const FOLLOWED_MORPH_WEIGHTS: WeakMap<
  THREE.Object3D,
  readonly IFollowedMorphWeight[]
> = new WeakMap();
