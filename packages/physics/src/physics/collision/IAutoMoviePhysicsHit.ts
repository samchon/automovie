/** The earliest detected contact in fractions of a cast. */
export interface IAutoMoviePhysicsHit {
  readonly type: "hit";
  /** Last clear prefix, absent when the start overlaps. */
  readonly safe: number | null;
  /** First blocked prefix, zero for initial contact. */
  readonly hit: number;
  /** All simultaneous witnesses in input order. */
  readonly ids: readonly string[];
}
