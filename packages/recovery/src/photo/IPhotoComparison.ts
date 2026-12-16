import type { AutoMovieRecoveryHumanPhotoField } from "@automovie/interface";

/** A single confirmed length under an orthographic camera, in native pixels. */
export interface IPhotoComparison {
  /** Index of the source view. */
  view: number;
  /** Physical measure that produced this projection. */
  field: AutoMovieRecoveryHumanPhotoField;
  /** Relative comparisons use the model's own stature and provide no metric evidence. */
  scale: "reference" | "stature" | "relative";
  /** For stature scaling only. Measured uses other referenced views, provided uses the caller's fixed height. */
  statureSource?: "measured" | "provided";
  /** Confirmed image span. */
  observed: number;
  /** Span predicted by the current model. */
  projected: number;
  /** Maximum span including both edge allowances, or null for a direct measurement. */
  upperBound: number | null;
  /** Projected minus observed span, or only the positive excess over an envelope. */
  residual: number;
  /**
   * Projected minus marked section row in pixels, positive downward.
   * Null unless the width has a defined vertical site, a floor mark and
   * an independently supplied model height for that site.
   */
  rowResidual: number | null;
  /**
   * Minimum maximum displacement of a marked endpoint for this pair alone.
   * Includes the pixel reference endpoints. Physical reference lengths are fixed.
   * This lower bound does not include perspective, pose or landmark ambiguity.
   */
  minimumShift: number;
}
