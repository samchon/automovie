/**
 * What two balls are apart right behind a touch on a face.
 *
 * The push along the normal then changes nothing along the face, so an error of the closing speed stays out of the first three.
 */
export interface IFlightGrip {
  /** Metres per second along the face between what friction leaves of both speeds, `v - s i / (1 + i)` for the slip `s`. */
  readonly speed: number;

  /** Metres per second between the slips of both lowest points. */
  readonly slip: number;

  /** Radians per second between both turning speeds about the normal. */
  readonly spin: number;

  /** Metres per second along the normal. */
  readonly lift: number;

  /** On a sliding landing the slip error already includes the remaining normal impulse. */
  readonly combined?: boolean;
}
