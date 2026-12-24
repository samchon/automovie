/** Each vertex's leaf: its base and tip, model metres, and the farthest vertex. */
export interface ILeafBlades {
  /** Its leaf's base, three numbers per vertex. */
  readonly base: Float32Array;

  /** Its leaf's tip, three numbers per vertex. */
  readonly tip: Float32Array;

  /** The greatest distance of a vertex from its leaf's base. */
  readonly reach: number;
}
