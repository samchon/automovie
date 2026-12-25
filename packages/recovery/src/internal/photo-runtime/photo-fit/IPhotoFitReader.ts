import type { IPhotoFit } from "./IPhotoFit";

/** A decoded silhouette model and its prepared predictor. */
export interface IPhotoFitReader {
  readonly fit: IPhotoFit;
  readonly predict: (
    inputs: (number | null)[][],
  ) => Promise<(number[] | null)[]>;
}
