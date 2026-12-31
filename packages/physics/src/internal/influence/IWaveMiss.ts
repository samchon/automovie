/** By how much one reading of waves can miss them. */
export interface IWaveMiss {
  /** Metres by which it misses the height. */
  readonly height: number;

  /** Horizontal metres between the place that is asked and the one whose normal and flow are read. */
  readonly place: number;

  /** What rounded phases add to the rise per horizontal metre at the rest place. */
  readonly rise: number;

  /** What they add to the derivative of the horizontal map. */
  readonly map: number;

  /** What they add to the speed of the water, metres per second. */
  readonly flow: number;
}
