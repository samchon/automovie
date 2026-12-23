/** Published speeds to state as a walk's or a run's `pace`. */
export namespace AutoMovieMotionHumanPace {
  /**
   * A slow outdoor walk. The source measures 0.82 m/s, about 85 steps a minute
   * (Murtagh, Mair, Aguiar, Tudor-Locke and Murphy 2021, Sports Med 51:125). The
   * Froude number is that speed over a hip height of 0.93 m, the reference
   * adult's: 0.82² / (9.80665 · 0.93).
   */
  export const SLOW = { froude: 0.0737 } as const;

  /** The walk that costs ordinary limbs least a metre (PMID 21653821). */
  export const NORMAL = { froude: 0.25 } as const;

  /**
   * A fast outdoor walk. The source measures 1.72 m/s, about 138 steps a minute
   * (Murtagh et al. 2021), over the same reference hip:
   * 1.72² / (9.80665 · 0.93).
   */
  export const FAST = { froude: 0.3244 } as const;

  /**
   * An easy run, about 2.3 m/s. The duty factors of the runs follow Alexander
   * (1984) and Novacheck (1998).
   */
  export const JOG = { froude: 0.6, duty: 0.4 } as const;

  /** A run, about 3.4 m/s. */
  export const RUN = { froude: 1.3, duty: 0.35 } as const;

  /** A run at full effort, about 6.8 m/s. */
  export const SPRINT = { froude: 5, duty: 0.25 } as const;
}
