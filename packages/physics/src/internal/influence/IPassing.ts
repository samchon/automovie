/** When a value passes 0, and how far that is proved. */
export interface IPassing {
  /** The first second that was found above 0, or `null` for none. */
  readonly second: number | null;

  /**
   * The first second behind which the value may pass 0 unseen, before the one that was found. `null` where it is
   * proved that it does not.
   */
  readonly open: number | null;
}
