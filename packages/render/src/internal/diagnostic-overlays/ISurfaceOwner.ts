import type * as THREE from "three";

import type { IDrawnMaterialRange } from "../camera-inspection/IDrawnMaterialRange";

/** One drawn object a surface point can lie on, or one copy of its batch. */
export interface ISurfaceOwner {
  /** The mesh that holds the geometry. */
  readonly object: THREE.Mesh;

  /** Digest of this frame's stored indices or unindexed positions. */
  readonly topology: () => string;

  /** The index ranges drawn under the owner's path. */
  readonly ranges: readonly IDrawnMaterialRange[];

  /** The owner's placement, including a batch copy's. */
  readonly world: THREE.Matrix4;
}
