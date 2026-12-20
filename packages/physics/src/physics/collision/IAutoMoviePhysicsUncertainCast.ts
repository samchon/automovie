/** A cast for which the first contact remains unresolved. */
export interface IAutoMoviePhysicsUncertainCast {
  readonly type: "uncertain";
  /** Last clear prefix, absent when the initial test is unresolved. */
  readonly safe: number | null;
  /** Closed interval in cast fractions that remains undecided. */
  readonly interval: readonly [number, number];
  /** Candidates whose distances remained unresolved. */
  readonly ids: readonly string[];
  /** Missing evidence, independent of the candidate order. */
  readonly reason: string;
}
