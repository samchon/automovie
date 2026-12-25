/** What of the matter beside a thread counts for each of its edges. */
export interface ILooseThreadMatter {
  /** Strain for each newton metre, 0 for an edge that cannot be stretched. */
  readonly gives: Float64Array;

  /** Seconds by which its stress runs ahead of its strain. */
  readonly retardations: Float64Array;

  /** Strain that stays. */
  readonly wear: Float64Array;
}
