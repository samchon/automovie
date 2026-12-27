/**
 * Original source support for an observed open arc and its two ordered cut
 * endpoints.
 */
export interface IAutoMovieRecoveryOpenArcIncidence {
  /** Original source triangle IDs supporting the observed arc. */
  faces: ReadonlySet<number>;

  /** Observed first and last point's source edge or vertex addresses. */
  ends: readonly [
    IAutoMovieRecoveryOpenArcIncidence.IEnd,
    IAutoMovieRecoveryOpenArcIncidence.IEnd,
  ];
}

/** The source address of an open arc's endpoint. */
export namespace IAutoMovieRecoveryOpenArcIncidence {
  /**
   * The source edge, or vertex when `a` equals `b`, that an observed endpoint
   * lies on.
   */
  export interface IEnd {
    /** First original edge-end vertex address. */
    a: number;

    /** Second original edge-end vertex address. */
    b: number;

    /**
     * The two vertex addresses of the border edge over which the arc leaves the
     * source here. Where both ends of an arc lie in one vertex, as at the corner
     * of a hole, only this tells which border path each end follows. Omitted
     * when the cut does not know it.
     */
    rim?: readonly [number, number];
  }
}
