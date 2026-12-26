/** How far a place lies outside of a support region. */
export interface ISupportDistance {
  readonly success: true;

  /**
   * Level distance to the nearest place that the contacts can bear, metres, and 0 inside. It is never shorter than
   * the true one and longer by the tolerance at most. `null` where the region has no end in a direction that was
   * searched, or the search came no nearer: then only the region itself tells it.
   */
  readonly distance: number | null;
}
