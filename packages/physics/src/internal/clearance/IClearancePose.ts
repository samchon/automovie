/** One placed pose of all links. */
export interface IClearancePose {
  /** The place in the domain. */
  readonly at: Float64Array;
  /** Seven numbers for each link. */
  readonly places: Float64Array;
  /** Whether the pose is admitted. A breach at another one says nothing. */
  readonly counts: boolean;
  /** The closed distances read at this pose so far, in metres. One that was not asked is absent. */
  readonly loops: (number | undefined)[];
}
