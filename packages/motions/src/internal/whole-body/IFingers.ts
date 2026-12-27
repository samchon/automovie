/** Degrees of the digits of a hand by their names. */
export type IFingers = Readonly<Partial<Record<"Thumb" | "Index" | "Middle" | "Ring" | "Little", IFingers.IDigit>>>;
export namespace IFingers {
  /**
   * Degrees of the three joints from the hand to the tip, and the spread of the first one.
   *
   * With a spread of 0 the four fingers lie side by side. A positive one leads the index and the middle finger toward the
   * thumb, and the ring and the little finger away from it.
   */
  export type IDigit = readonly [base: number, middle: number, end: number, spread?: number];
}
