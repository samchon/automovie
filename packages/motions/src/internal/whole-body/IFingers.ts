/** Degrees of the digits of a hand by their names. */
export type IFingers = Readonly<Partial<Record<"Thumb" | "Index" | "Middle" | "Ring" | "Little", IFingers.IDigit>>>;
export namespace IFingers {
  /** Degrees of the three joints from the hand to the tip, and the spread of the first one. */
  export type IDigit = readonly [base: number, middle: number, end: number, spread?: number];
}
