import type * as THREE from "three";

import type { IShadowExtents } from "./IShadowExtents";
import { appendShadowExtent } from "./appendShadowExtent";

/** The bounds of what throws and what receives shadows, in world space. */
export function readShadowExtents(root: THREE.Object3D): IShadowExtents {
  const extents: IShadowExtents = { casters: [], receivers: [] };
  root.traverseVisible((object): void => appendShadowExtent(extents, object));
  return extents;
}
