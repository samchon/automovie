import type * as THREE from "three";

import type { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";

/**
 * Whether an object is a morph region piece that `attachMorphRegionMesh` hung
 * under its part's mesh, which draws part of that part and is no part of its
 * own.
 *
 * A copy of it is one as well, unless its maker takes the mark off, as the
 * outline pass does with its shells.
 */
export function isMorphRegionMesh(
  object: THREE.Object3D,
): object is PosedSkinnedMesh {
  return (
    isAutoMovieSkinnedMesh(object) &&
    object.userData.automovieMorphRegion === true
  );
}
