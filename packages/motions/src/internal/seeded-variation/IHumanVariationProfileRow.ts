/** The measured means for one cohort walking at a comfortable pace. */
export interface IHumanVariationProfileRow {
  step: number;
  cadence: number;
  width?: number;
  swing?: number;
  asymmetry?: number;
  citation: string;
}
