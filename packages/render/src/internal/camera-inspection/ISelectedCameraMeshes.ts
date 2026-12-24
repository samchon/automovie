import type { Mesh } from "three";

import type { IDrawnMaterialRange } from "./IDrawnMaterialRange";

/** The meshes whose triangles a camera measurement examines. */
export interface ISelectedCameraMeshes {
  readonly selected: readonly ISelectedCameraMeshes.IMesh[];

  /** How many triangles they draw together. */
  readonly triangles: number;
}
export namespace ISelectedCameraMeshes {
  /** One mesh, its drawn ranges and how far its drawing may be off, in metres. */
  export interface IMesh {
    readonly mesh: Mesh;
    readonly ranges: readonly IDrawnMaterialRange[];
    readonly slack: number;
  }
}
