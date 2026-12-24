import type { IPhotoSubjectView } from "../../photo/IPhotoSubjectView";

/** One trial: the values of the model and the cameras. */
export interface IPhotoFitState {
  readonly values: readonly number[];
  readonly cameras: readonly IPhotoSubjectView.ICamera[];
}
