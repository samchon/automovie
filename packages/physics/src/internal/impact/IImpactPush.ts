/** What a common solve of several touches gives. */
export interface IImpactPush {
  /** Push along each row of the system. */
  readonly pushes: Float64Array;

  /** Speed along each row afterwards. */
  readonly speeds: Float64Array;
}
