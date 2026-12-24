/** One play as the recipient shows it. */
export interface IReceivedPlay {
  /** World matrices of the frames named by the pointers, at each probe. */
  readonly nodes: number[][][];

  /** World coordinates of every vertex at each probe, one after another. */
  readonly vertices: number[];

  /**
   * Metres that the farthest vertex of each bone moved when the bone was turned
   * about each of its axes so that this vertex should move one millimetre. Null
   * for a bone that carries no vertex alone, or none beside that axis.
   */
  readonly turned: (number | null)[];

  /** Largest metres that a vertex moved when the channel of each bone was left out. */
  readonly dropped: number[];
}
