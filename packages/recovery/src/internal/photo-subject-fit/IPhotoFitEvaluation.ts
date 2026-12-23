import type { IPhotoSubjectModel } from "../../photo/IPhotoSubjectModel";

/** The differences between one trial and the photos. */
export interface IPhotoFitEvaluation {
  /** Half the sum of the squares, with outliers counted less. */
  readonly cost: number;

  /** Differences in standard deviations: the photos in order, then the lengths, then the prior. */
  readonly residuals: readonly number[];

  /** Factor of each row that gives half its square the slope of the cost. */
  readonly weights: readonly number[];

  /** The shape in every photo. */
  readonly shapes: readonly IPhotoSubjectModel.IShape[];
}
