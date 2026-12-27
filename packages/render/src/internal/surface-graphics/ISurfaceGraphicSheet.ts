import type * as THREE from "three";

import type { ISurfaceGraphicAnchor } from "./ISurfaceGraphicAnchor";

/** The geometry of one graphic layer, laid on a surface. */
export interface ISurfaceGraphicSheet {
  /** The drawn geometry, unindexed, in the face's frame (or in `carrier`'s local frame). */
  geometry: THREE.BufferGeometry;

  /** Where each vertex lies on the surface, in the order of the vertices. */
  anchors: readonly ISurfaceGraphicAnchor[];

  /** What shows the sheet by its visibility. A sheet without it always shows. */
  key?: THREE.Object3D;

  /**
   * Carrier skinned mesh when this sheet is GPU-skinned in `carrier`'s local
   * frame and also needs rest-space morph updates on the CPU.
   */
  carrier?: THREE.SkinnedMesh;

  /** The GPU-skinned overlay mesh whose bounds invalidate after a morph update. */
  overlay?: THREE.SkinnedMesh;
}
