/** A number of a pair that its two materials do not tell together, and what is taken for it. */
export interface ILooseGuess {
  /** Which number. */
  readonly field: "friction" | "restitution";

  /** What is taken. */
  readonly value: number;

  /** What each material states about the other when they disagree, else `null`. */
  readonly stated: readonly [number, number] | null;
}
