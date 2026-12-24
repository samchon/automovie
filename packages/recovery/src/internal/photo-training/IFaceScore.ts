/** Mean absolute errors of a face correction in millimetres, one per corrected field. */
export interface IFaceScore {
  count: number;
  /** On how many faces the model corrected the field instead of abstaining. */
  applied: number[];
  projected: number[];
  average: number[];
  fitted: number[];
}
