/** A head-relative field path and its projected or regression-adjusted value in mm. */
export interface IPhotoFaceEstimate {
  field: string;
  value: number;
  learned?: boolean;
}
