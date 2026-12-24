import type * as THREE from "three";

import type { ISurfaceGraphicAnchor } from "./ISurfaceGraphicAnchor";

/** The geometry of one graphic layer, laid on a surface. */
export interface ISurfaceGraphicSheet {
  /** The drawn geometry, unindexed, in the face's frame. */
  geometry: THREE.BufferGeometry;

  /** Where each vertex lies on the surface, in the order of the vertices. */
  anchors: readonly ISurfaceGraphicAnchor[];
}
