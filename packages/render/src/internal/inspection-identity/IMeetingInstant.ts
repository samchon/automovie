/** An instant to place, with the span that it halves. */
export interface IMeetingInstant {
  /** The instant, film seconds. */
  readonly seconds: number;

  /** The latest instant before it at which the pair is known to be free. */
  readonly from: number;

  /** The earliest one after it. */
  readonly to: number;

  /** How often the whole span was halved before. */
  readonly depth: number;
}
