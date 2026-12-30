import type { IIndexedCorners } from "./IIndexedCorners";

/** Points whose hull, grown by a radius, holds a solid, in the frame of its link. */
export interface IClearanceCorners {
  readonly count: number;
  /** Three coordinates for each point, metres. */
  readonly vertices: Float64Array;
  /** Three coordinates per vertex relative to {@link centre}, preserving extent under large centres. */
  readonly offsets?: Float64Array;
  /** Original translation and rotated vertices when centring could lose the hull mean. */
  readonly origin?: Float64Array;
  readonly corners?: Float64Array;
  /** Points before the solid turn, with its quaternion in xyzw order. */
  readonly source?: Float64Array;
  /** The original indexed mesh, expanded only for an ambiguous ground query. */
  readonly tree?: IIndexedCorners;
  readonly turns?: Float64Array;
  /** Displacement bound for the stored corners after their solid turn. */
  readonly turnError?: number;
  /** Same features before adding the solid translation, when carried separately. */
  readonly local?: IClearanceCorners;
  /** Metres by which the hull of the points is grown. */
  readonly radius: number;
  /** Centre of a ball around the grown solid. */
  readonly centre: Float64Array;
  /** Radius of that ball. */
  readonly reach: number;
}
