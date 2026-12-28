/** Anchor and tip positions per vertex (model metres) and maximum reach from anchor. */
export interface IWindBlades {
  /** Anchor position of each vertex's connected piece, three floats per vertex. */
  readonly base: Float32Array;

  /** Tip position of each vertex's connected piece, three floats per vertex. */
  readonly tip: Float32Array;

  /** Maximum distance of any vertex from its piece's anchor, metres. */
  readonly reach: number;
}
