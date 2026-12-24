/** Where the hand is and how it holds the racket at one instant of a stroke. */
export interface IRacketMark {
  /** The hand from the racket's shoulder, in arm lengths of an upper arm and a forearm. */
  readonly hand: Vector;

  /** The way the head of the racket points from the hand; no unit length. */
  readonly head: Vector;

  /** The way the strings on the palm's side face; no unit length. */
  readonly palm: Vector;
}

/** Outward from the racket's shoulder, up and ahead. */
type Vector = readonly [out: number, up: number, ahead: number];
