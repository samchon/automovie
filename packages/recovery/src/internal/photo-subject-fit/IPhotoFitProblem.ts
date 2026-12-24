import type { IPhotoSubjectModel } from "../../photo/IPhotoSubjectModel";
import type { IPhotoSubjectOptions } from "../../photo/IPhotoSubjectOptions";
import type { IPhotoSubjectView } from "../../photo/IPhotoSubjectView";

/** An admitted request. */
export interface IPhotoFitProblem {
  readonly model: IPhotoSubjectModel;
  readonly views: readonly IPhotoSubjectView[];
  readonly lengths: readonly IPhotoSubjectOptions.ILength[];

  /** Residual in standard deviations from which a mark counts less, or infinity. */
  readonly outlier: number;

  /** Rows `W` over all parameters with `|W (p - mean)|` in standard deviations. */
  readonly prior: readonly { readonly row: readonly number[]; readonly right: number }[];
}
