import type { IAutoMovieMesh } from "@automovie/interface";

import type { IHumanInspectionView } from "./IHumanInspectionView";

/** Mesh and mask records used to trace raster components to source faces. */
export interface IHumanTopologySource {
  /** Capture record that supplied the physical mesh and projected samples. */
  readonly view: IHumanInspectionView;
  /** Construction mesh in the vertex and face order used by the samples. */
  readonly mesh: IAutoMovieMesh;
  /** Mask of the complete subject or of a subset of its triangle owners. */
  readonly mask: "silhouette" | "part";
  /** Native component membership. Island i is i+1, hole i is -(i+1), other pixels are zero. */
  readonly labels?: Int32Array;
  /** Recorded correspondences at labelled pixels in this view. */
  readonly witnesses?: readonly IWitness[];
}

/** A recorded sample in the native mask, never an inverse projection of a box. */
type IWitness = {
  readonly x: number;
  readonly y: number;
  readonly source: string;
} & (
  | { readonly type: "edge"; readonly vertices: readonly [number, number]; readonly face: number }
  | { readonly type: "opening"; readonly name: string; readonly borderingFaces: readonly [number, number] }
  | {
      readonly type: "occlusion";
      readonly visibleFace: number;
      readonly hiddenFace: number;
      /** Positive distances from the same camera along the same ray, in metres. */
      readonly visibleDepth: number;
      readonly hiddenDepth: number;
    }
);
