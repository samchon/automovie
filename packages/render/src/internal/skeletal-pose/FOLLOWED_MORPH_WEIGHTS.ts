import type * as THREE from "three";

import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";
import type { IFollowedMorphWeight } from "./IFollowedMorphWeight";

/**
 * The weights that each mesh takes from another piece of its part, for targets
 * that reached it by an edit after the pose writers were prepared.
 */
export const FOLLOWED_MORPH_WEIGHTS: ISymbolSlot<
  THREE.Object3D,
  readonly IFollowedMorphWeight[]
> = createSymbolSlot("automovieFollowedMorphWeights");
