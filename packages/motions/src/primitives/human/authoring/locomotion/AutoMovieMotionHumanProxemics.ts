/**
 * Gaps between two people, metres from the front of one's chest to the other's,
 * to state as an approach's `at`.
 *
 * Hall (1966, The Hidden Dimension) measured the zones: intimate under 0.45 m,
 * personal 0.45 to 1.2 m, social 1.2 to 3.6 m. Each value lies inside its zone.
 */
export namespace AutoMovieMotionHumanProxemics {
  /** An embrace or a whisper: the middle of the intimate far phase. */
  export const INTIMATE = 0.3;

  /** Squared up within arm's reach: the middle of the personal close phase. */
  export const FACE_TO_FACE = 0.6;

  /** Acquaintances talking, out of arm's reach: the personal far phase. */
  export const PERSONAL = 1;

  /**
   * Two strikers squared off: the middle of the 1.01 to 2.00 m that taekwondo
   * fighters keep for 60 % of a fight (Maloney, Renshaw and Farrow 2021, Int J
   * Perf Anal Sport 21:993).
   */
  export const FIGHTING = 1.5;

  /** Impersonal business: the middle of the social close phase. */
  export const SOCIAL = 1.6;
}
