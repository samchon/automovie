/** A single confirmed length under an orthographic camera, in native pixels. */
export interface IPhotoComparison {
  /** Index of the source view. */
  view: number;
  /** Physical measure that produced this projection, or the section of an oblique width. */
  field: string;
  /**
   * What scales the photo: its own `reference`, the name of an observed
   * measure, or `relative`. Relative comparisons use the model's own scale
   * measure and provide no metric evidence.
   */
  scale: string;
  /** For a scale from an observed measure only. Measured uses other scaled views, provided uses the caller's fixed length. */
  scaleSource?: "measured" | "provided";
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
   * Null unless the section has a defined landmark, the photo marks the other
   * end of a distance to it and the model supplies that distance.
   */
  rowResidual: number | null;
  /**
   * Minimum maximum displacement of a marked endpoint for this pair alone.
   * Includes the pixel reference endpoints. Physical reference lengths are fixed.
   * This lower bound does not include perspective, pose or landmark ambiguity.
   */
  minimumShift: number;
}
