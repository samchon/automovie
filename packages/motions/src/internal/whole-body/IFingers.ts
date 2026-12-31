import type { IAutoMovieStagingNumber } from "@automovie/interface";

/**
 * Degrees of the digits of a hand by their names.
 *
 * @template Quantity Plain numbers, or staging numbers that are drawn or read from a table.
 */
export type IFingers<Quantity extends IAutoMovieStagingNumber = number> =
  Readonly<Partial<Record<"Thumb" | "Index" | "Middle" | "Ring" | "Little", IFingers.IDigit<Quantity>>>>;
export namespace IFingers {
  /**
   * Degrees of the three joints from the hand to the tip, and the spread of the first one.
   *
   * With a spread of 0 the four fingers lie side by side. A positive one leads the index and the middle finger toward the
   * thumb, and the ring and the little finger away from it.
   */
  export type IDigit<Quantity extends IAutoMovieStagingNumber = number> =
    readonly [base: Quantity, middle: Quantity, end: Quantity, spread?: Quantity];
}
