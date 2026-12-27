/** How `formatQuantity` prints a number. */
export interface IFormatQuantityProps {
  /** Unit printed after the number; metres may become a smaller length unit. */
  readonly unit?: string | undefined;

  /** Smallest step of the value that has a meaning, in its unit. */
  readonly resolution?: number | undefined;

  /**
   * Keep the zeros at the end, so a readout that changes does not jump; not by
   * default.
   */
  readonly steady?: boolean;

  /** Language of the number; the page's by default. */
  readonly locale?: string;
}
