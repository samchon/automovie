/** A place over a part of a flight as cubics of the seconds since the begin of that part. */
export interface ITargetPiece {
  /** Seconds since the begin of the flight. */
  readonly from: number;

  /** The end, Infinity for the last piece. */
  readonly to: number;

  /** Four coefficients for x, y and z, lowest order first, metres. */
  readonly place: readonly [readonly number[], readonly number[], readonly number[]];
}
