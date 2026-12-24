/** A number of a pair that is not told, or that contradicts another one, and what is taken for it. */
export interface ILooseGuess {
  /** Which number. `order` stands for a friction in motion that is above that at rest. */
  readonly field: "friction" | "sliding" | "order" | "restitution";

  /** What is taken. */
  readonly value: number;

  /**
   * What each material states about the other when they disagree, else `null`. Of `order` it is the
   * friction at rest and that in motion.
   */
  readonly stated: readonly [number, number] | null;
}
