/** Points whose hull, grown by a radius, holds a solid, in the frame of its link. */
export interface IClearanceCorners {
  readonly count: number;
  /** Three coordinates for each point, metres. */
  readonly vertices: Float64Array;
  /** Three coordinates per vertex relative to {@link centre}, preserving extent under large centres. */
  readonly offsets?: Float64Array;
  /** Metres by which the hull of the points is grown. */
  readonly radius: number;
  /** Centre of a ball around the grown solid. */
  readonly centre: Float64Array;
  /** Radius of that ball. */
  readonly reach: number;
}
