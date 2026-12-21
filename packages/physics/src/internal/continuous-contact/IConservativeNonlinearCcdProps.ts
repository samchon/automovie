/** Inputs to conservative piecewise-linear nonlinear CCD over `[0, tmax]`. */
export interface IConservativeNonlinearCcdProps {
  /** Signed separation distance at time `t in [0, tmax]` in metres. */
  readonly distance: (t: number) => number;
  /**
   * Certified upper bound on chord linearization deviation over `[ti0, ti1]`,
   * i.e. `max_{t in [ti0, ti1]} ||p(t) - lerp(p(ti0), p(ti1), u)||` summed across
   * both moving primitives, in metres.
   */
  readonly maxDeviation: (ti0: number, ti1: number) => number;
  /**
   * Piecewise-linear CCD query over `[ti0, ti1]` with inflated minimum
   * separation `inflatedMinDistance` (metres). Returns local TOI in `[0, 1]`
   * if impacting, or `null` if certified clear on `[ti0, ti1]`.
   */
  readonly linearCcd: (
    ti0: number,
    ti1: number,
    inflatedMinDistance: number,
    noZeroToi: boolean,
  ) => number | null;
  /** Minimum allowed separation distance in metres (default `0`). */
  readonly minDistance?: number;
  /** Upper time horizon `tmax > 0` (default `1`). */
  readonly tmax?: number;
  /**
   * Conservative rescaling factor in `(0, 1]` (default `0.9`, matching
   * `ipc-toolkit` `DEFAULT_CCD_CONSERVATIVE_RESCALING` = 0.8..0.9).
   */
  readonly conservativeRescaling?: number;
  /** Maximum adaptive piece subdivisions before emitting `undecided` (default `64`). */
  readonly maxSubdivisions?: number;
  /** Optional film-second base offset for witness reporting. */
  readonly filmSecondOffset?: number;
}
