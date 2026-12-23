/** Estimated body controls and their synthetic held-out errors, in the model's control order. */
export interface IPhotoControlEstimate {
  /** The control each value belongs to. */
  names: string[];
  controls: number[];
  errors: number[];
}
