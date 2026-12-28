import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

import type { ISurfaceOutlineCell } from "./ISurfaceOutlineCell";

/** A track's rest cells and their bounds in the face frame. */
export interface ISurfaceClip {
  cells: readonly ISurfaceOutlineCell[];
  tree: IAutoMovieMeshQueryHierarchy<ISurfaceClip.IEntry>;
}

export namespace ISurfaceClip {
  /** A cell keeps its original draw order after spatial partitioning. */
  export interface IEntry extends IAutoMovieMeshQueryHierarchy.IEntry {
    index: number;
  }
}
