import type { IPhotoSubjectModel } from "../../photo/IPhotoSubjectModel";
import type { IPhotoSubjectOptions } from "../../photo/IPhotoSubjectOptions";
import type { IPhotoSubjectView } from "../../photo/IPhotoSubjectView";
import type { IPhotoMeshEdge } from "./IPhotoMeshEdge";

/** The usable part of a request. */
export interface IPhotoFitProblem {
  readonly model: IPhotoSubjectModel;
  readonly views: readonly IPhotoSubjectView[];
  readonly lengths: readonly IPhotoSubjectOptions.ILength[];

  /** Residual in standard deviations from which a mark counts less, or infinity. */
  readonly outlier: number;

  /** Most trial steps, or null for the usual limit. */
  readonly iterations: number | null;

  /** Rows `W` over all parameters with `|W (p - mean)|` in standard deviations. */
  readonly prior: readonly { readonly row: readonly number[]; readonly right: number }[];

  /** The edges of the start shapes that are compared with an outline, once for each index array. */
  readonly topologies: readonly IPhotoFitProblem.ITopology[];
}
export namespace IPhotoFitProblem {
  /** The edges of the triangles that one index array lists. */
  export interface ITopology {
    readonly indices: ArrayLike<number>;
    readonly edges: readonly IPhotoMeshEdge[];
  }
}
