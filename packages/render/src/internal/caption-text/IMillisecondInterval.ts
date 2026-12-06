/**
 * A cue's frame interval on the whole-millisecond clock.
 */
export interface IMillisecondInterval {
  /** The first millisecond. */
  start: number;

  /** The millisecond after the last one. */
  end: number;
}
