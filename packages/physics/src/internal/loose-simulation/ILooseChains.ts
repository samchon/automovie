/**
 * How the pieces of all cords hang together. A cut cord is one part of several chains, and its pieces
 * and points do not stand in the order in which they lie.
 */
export interface ILooseChains {
  /** Number of the chain of each piece. */
  readonly chains: Int32Array;

  /** Metres along its chain at which each piece begins, on the shape that the rig declares. */
  readonly along: Float64Array;

  /** Metres of the whole chain of each piece when it is a ring, else infinity. */
  readonly rings: Float64Array;

  /** Piece before each piece, or -1. */
  readonly befores: Int32Array;

  /** Piece behind each piece, or -1. */
  readonly behinds: Int32Array;

  /** Pieces that end at each point. */
  readonly around: readonly (readonly number[])[];
}
