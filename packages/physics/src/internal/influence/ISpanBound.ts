/** Between which numbers the distance of two points stays over a time. */
export interface ISpanBound {
  /** Metres, not below 0. */
  readonly least: number;

  /** Metres. */
  readonly greatest: number;

  /** Greatest rate of the distance, metres per second. Below 0 where the points come together all the time. */
  readonly fastest: number;
}
