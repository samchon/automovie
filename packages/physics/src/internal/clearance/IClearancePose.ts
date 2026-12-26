/** One placed pose of all links. */
export interface IClearancePose {
  /** The place in the domain. */
  readonly at: Float64Array;
  /** Seven numbers for each link. */
  readonly places: Float64Array;
  /** Whether the pose is admitted. A breach at another one says nothing. */
  readonly counts: boolean;
  /** Cached closed-loop readings evaluated once at this pose (`NaN` if unevaluated). */
  readonly loops?: Float64Array;
}
