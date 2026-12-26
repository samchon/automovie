/**
 * The faces of a surface together with the faces round each of its rows, so
 * that a way can be walked over it.
 */
export interface IGarmentSheet {
  /** Three rows per face, counterclockwise seen from outside. */
  readonly indices: Uint32Array;

  /** Where the faces of each row begin in `faces`, with the end of the last row behind them. */
  readonly starts: Uint32Array;

  /** Faces round every row, one row after another. */
  readonly faces: Uint32Array;

  /** Original draw triangle for every retained face. */
  readonly ordinals: Uint32Array;

  /** First original triangle with an edge already used by two other faces. */
  readonly nonmanifold?: number;

  /** One at each corner opposite a free edge. */
  readonly free: Uint8Array;

  /** One for a row on a free edge. */
  readonly rim: Uint8Array;
}
