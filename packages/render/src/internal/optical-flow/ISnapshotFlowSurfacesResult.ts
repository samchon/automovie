import type * as THREE from "three";

import type { IFlowSurface } from "./IFlowSurface";

/** What `snapshotFlowSurfaces` read of a placed second. */
export interface ISnapshotFlowSurfacesResult {
  /** The CPU-readable surfaces in traversal order. */
  readonly surfaces: IFlowSurface[];

  /** The drawn meshes whose surface the CPU cannot reproduce. */
  readonly unreadable: THREE.Mesh[];
}
